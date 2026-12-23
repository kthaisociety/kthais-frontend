"use client"

import { useEffect, useRef } from "react"

interface AsciiGridProps {
  className?: string
  color?: string
  cellSize?: number
  logoSrc?: string
  logoPosition?: "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right"
  logoScale?: number
  enableDripping?: boolean
}

interface Drip {
  col: number
  startRow: number
  currentRow: number
  speed: number
  intensity: number
}

// Pi digits in order to minimize visible repetition across the grid
const PI_DIGITS =
  "31415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679821480865132823066470938446095505822317253594081284811174502841027019385211055596446229489549303819644288109756659334461284756482337867831652712019091456485669234603486104543266482133936072602491412737245870066063155881748815209209628292540917153643678925903600113305305488204665213841469519415116094330572703657595919530921861173819326117931051185480744623799627495673518857527248912279381830119491298336733624406566430860213949463952247371907021798609437027705392171762931767523846748184676694051320005681271452635608277857713427577896091736371787214684409012249534301465495853710507922796892589235420199561121290219608640344181598136297747713099605187072113499999983729780499510597317328160963185950244594553469083026425223082533446850352619311881710100031378387528865875332083814206171776691473035982534904287554687311595628638823537875937519577818577805321712268066130019278766111959092164201989380952572010654858632788659361533818279682303019520353018529689957736225994138912497217752834791315155748572424541506959508295331168617278558890750983817546374649393192550604009277016711390098488240128583616035637076601047101819429555961989467678374494482553797747268471040475346462080466842590694912933136770289891521047521620569660240580381501935112533824300355876402474964732639141992726042699227967823547816360093417216412199245863150302861829745557067498385054945885869269956909272107975093029553211653449872027559602364806654991198818347977535663698074265425278625518184175746728909777727938000816470600161452491921732172147723501414419735685481613611573525521334757418494684385233239073941433345477624168625189835694855620992192221842725502542568876717904946016534668049886272327917860857843838279679766814541009538837863609506800642251252051173929848960841284886269456042419652850222106611863067442786220391949450471237137869609563643719172874677646575739624138908658326459958133904780275900994657640789512694683983525957098258226205224894077267194782684826014769909026401363944374553050682034962524517493996514314298091906592509372216964615157098583874105978859597729754989301617539284681382686838689427741559918559252459539594310499725246808459872736446958486538367362226260991246080512438843904512441365497627807977156914359977001296160894416948685558484063534220722258284886481584560285060168427394522674676788952521385225499546667278239864565961163548862305774564980355936345681743241125150760694794510965960940252288797108931456691368672287489405601015033086179286809208747609178249385890097149096759852613655497818931297848216829989487226588048575640142704775551323796414515237462343645428584447952658678210511413547357395231134271661021359695362314429524849371871101457654035902799344037420073105785390621983874478084784896833214457138687519435064302184531910484810053706146806749192781911979399520614196634287544406437451237181921799983910159195618146751426912397489409071864942319615679452080951465502252316038819301420937621378559566389377870830390697920773467221825625996615014215030680384477345492026054146659252014974428507325186660021324340881907104863317346496514539057962685610055081066587969981635747363840525714591028970641401109712062804390397595156771577004203378699360072305587631763594218731251471205329281918261861258673215791984148488291644706095752706957220917567116722910981690915280173506712748583222871835209353965725121083579151369882091444210067510334671103"

const REVEAL_DURATION = 2000
const MOUSE_RADIUS = 40
const MOUSE_RADIUS_SQ = MOUSE_RADIUS * MOUSE_RADIUS

export function AsciiGrid({
  className,
  color = "#1954A6",
  cellSize = 16,
  logoSrc,
  logoPosition = "center",
  logoScale = 0.6,
  enableDripping = true,
}: AsciiGridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const loadedImgRef = useRef<HTMLImageElement | null>(null)
  const logoConfigRef = useRef({ logoPosition, logoScale })
  const rebuildMaskRef = useRef<(() => void) | null>(null)

  // Keep logo position/scale up to date without tearing down the canvas loop
  useEffect(() => {
    logoConfigRef.current = { logoPosition, logoScale }
    rebuildMaskRef.current?.()
  }, [logoPosition, logoScale])

  // Load logoSrc once per change instead of reloading on every mount & resize
  useEffect(() => {
    if (!logoSrc) {
      loadedImgRef.current = null
      rebuildMaskRef.current?.()
      return
    }

    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (cancelled) return
      loadedImgRef.current = img
      rebuildMaskRef.current?.()
    }
    img.src = logoSrc

    return () => {
      cancelled = true
    }
  }, [logoSrc])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Pre-rendered static grid cache so active frames blit one image instead of
    // redrawing thousands of static glyphs with ctx.fillText every frame.
    const baseCanvas = document.createElement("canvas")
    const baseCtx = baseCanvas.getContext("2d")
    const maskCanvas = document.createElement("canvas")
    const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true })

    let animationFrameId: number | null = null
    let isInView = true
    let isDocumentVisible = !document.hidden
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    let prefersReducedMotion = reducedMotionQuery.matches

    const startTime = performance.now()
    let lastFrameTime = 0

    // Cached geometry (updated only on resize; never read from DOM inside render)
    let cssWidth = 0
    let cssHeight = 0
    let dpr = 1
    let cols = 0
    let rows = 0

    // Precomputed per-cell arrays (no per-frame string keys or DOM reads)
    let inLogoGrid = new Uint8Array(0)
    let revealTimes = new Float32Array(0)
    const dirtyCells = new Set<number>()

    const mouse = { x: -1000, y: -1000, active: false }
    const drips: Drip[] = []

    const initDrips = (colCount: number) => {
      drips.length = 0
      if (!enableDripping || colCount <= 0) return
      const numDrips = Math.floor(colCount / 16)
      for (let i = 0; i < numDrips; i += 1) {
        drips.push({
          col: Math.floor(Math.random() * colCount),
          startRow: -5,
          currentRow: -5,
          speed: 0.1 + Math.random() * 0.1,
          intensity: 0.6 + Math.random() * 0.4,
        })
      }
    }

    const rebuildMaskAndBase = () => {
      if (cssWidth <= 0 || cssHeight <= 0 || cols <= 0 || rows <= 0) return

      const cellCount = rows * cols
      if (inLogoGrid.length !== cellCount) {
        inLogoGrid = new Uint8Array(cellCount)
      } else {
        inLogoGrid.fill(0)
      }

      const img = loadedImgRef.current
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0 && maskCtx) {
        const { logoPosition: pos, logoScale: scaleFactor } = logoConfigRef.current
        maskCanvas.width = cssWidth
        maskCanvas.height = cssHeight
        maskCtx.clearRect(0, 0, cssWidth, cssHeight)

        const scale =
          Math.min(cssWidth / img.naturalWidth, cssHeight / img.naturalHeight) *
          scaleFactor
        const w = img.naturalWidth * scale
        const h = img.naturalHeight * scale

        let x: number
        let y: number
        switch (pos) {
          case "top-left":
            x = cssWidth * 0.05
            y = cssHeight * 0.05
            break
          case "top-right":
            x = cssWidth - w - cssWidth * 0.05
            y = cssHeight * 0.05
            break
          case "bottom-left":
            x = cssWidth * 0.05
            y = cssHeight - h - cssHeight * 0.05
            break
          case "bottom-right":
            x = cssWidth - w - cssWidth * 0.05
            y = cssHeight - h - cssHeight * 0.05
            break
          case "center":
          default:
            x = (cssWidth - w) / 2
            y = (cssHeight - h) / 2
            break
        }

        maskCtx.drawImage(img, x, y, w, h)
        const maskData = maskCtx.getImageData(0, 0, cssWidth, cssHeight).data

        const halfCell = cellSize / 2
        for (let i = 0; i < rows; i += 1) {
          const py = Math.floor(i * cellSize + halfCell)
          if (py >= 0 && py < cssHeight) {
            const rowPixelOffset = py * cssWidth
            const rowCellOffset = i * cols
            for (let j = 0; j < cols; j += 1) {
              const px = Math.floor(j * cellSize + halfCell)
              if (
                px >= 0 &&
                px < cssWidth &&
                maskData[(rowPixelOffset + px) * 4 + 3] > 50
              ) {
                inLogoGrid[rowCellOffset + j] = 1
              }
            }
          }
        }
      }

      if (!baseCtx) return
      baseCanvas.width = Math.round(cssWidth * dpr)
      baseCanvas.height = Math.round(cssHeight * dpr)
      baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
      baseCtx.clearRect(0, 0, cssWidth, cssHeight)
      baseCtx.font = `${cellSize}px monospace`
      baseCtx.fillStyle = color
      baseCtx.textAlign = "center"
      baseCtx.textBaseline = "middle"

      const halfCell = cellSize / 2
      const piLen = PI_DIGITS.length

      // Batch by opacity so globalAlpha only changes twice
      baseCtx.globalAlpha = 0.15
      for (let i = 0; i < rows; i += 1) {
        const y = i * cellSize + halfCell
        const rowOffset = i * cols
        for (let j = 0; j < cols; j += 1) {
          const idx = rowOffset + j
          if (inLogoGrid[idx] === 0) {
            baseCtx.fillText(PI_DIGITS[idx % piLen], j * cellSize + halfCell, y)
          }
        }
      }

      baseCtx.globalAlpha = 0.7
      for (let i = 0; i < rows; i += 1) {
        const y = i * cellSize + halfCell
        const rowOffset = i * cols
        for (let j = 0; j < cols; j += 1) {
          const idx = rowOffset + j
          if (inLogoGrid[idx] === 1) {
            baseCtx.fillText(PI_DIGITS[idx % piLen], j * cellSize + halfCell, y)
          }
        }
      }
    }

    const cancelScheduledFrame = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId)
        animationFrameId = null
      }
      lastFrameTime = 0
    }

    const drawStaticOrActive = (now: number) => {
      if (cssWidth <= 0 || cssHeight <= 0) return

      const elapsed = now - startTime
      const isRevealing = !prefersReducedMotion && elapsed < REVEAL_DURATION
      const dtFactor =
        lastFrameTime > 0 ? Math.min(now - lastFrameTime, 50) / 16.667 : 1
      lastFrameTime = now

      if (enableDripping && !prefersReducedMotion) {
        for (let d = 0; d < drips.length; d += 1) {
          const drip = drips[d]
          drip.currentRow += drip.speed * dtFactor
          if (drip.currentRow > rows + 5) {
            drip.col = Math.floor(Math.random() * cols)
            drip.currentRow = -5
            drip.speed = 0.1 + Math.random() * 0.1
            drip.intensity = 0.6 + Math.random() * 0.4
          }
        }
      }

      const halfCell = cellSize / 2
      const piLen = PI_DIGITS.length

      if (!isRevealing) {
        // Fast path: blit the pre-rendered static grid in one GPU operation
        ctx.clearRect(0, 0, cssWidth, cssHeight)
        ctx.globalAlpha = 1
        ctx.drawImage(baseCanvas, 0, 0, cssWidth, cssHeight)

        const hasActiveDrips = enableDripping && !prefersReducedMotion && drips.length > 0
        if (!hasActiveDrips && !mouse.active) {
          return
        }

        dirtyCells.clear()

        if (hasActiveDrips) {
          for (let d = 0; d < drips.length; d += 1) {
            const drip = drips[d]
            if (drip.col >= 0 && drip.col < cols) {
              const rStart = Math.max(0, Math.floor(drip.currentRow - 2))
              const rEnd = Math.min(rows - 1, Math.ceil(drip.currentRow + 8))
              for (let i = rStart; i <= rEnd; i += 1) {
                dirtyCells.add(i * cols + drip.col)
              }
            }
          }
        }

        if (mouse.active) {
          const rStart = Math.max(0, Math.floor((mouse.y - MOUSE_RADIUS) / cellSize))
          const rEnd = Math.min(rows - 1, Math.ceil((mouse.y + MOUSE_RADIUS) / cellSize))
          const cStart = Math.max(0, Math.floor((mouse.x - MOUSE_RADIUS) / cellSize))
          const cEnd = Math.min(cols - 1, Math.ceil((mouse.x + MOUSE_RADIUS) / cellSize))
          for (let i = rStart; i <= rEnd; i += 1) {
            const y = i * cellSize + halfCell
            const dy = y - mouse.y
            const dySq = dy * dy
            if (dySq < MOUSE_RADIUS_SQ) {
              const rowOffset = i * cols
              for (let j = cStart; j <= cEnd; j += 1) {
                const dx = j * cellSize + halfCell - mouse.x
                if (dx * dx + dySq < MOUSE_RADIUS_SQ) {
                  dirtyCells.add(rowOffset + j)
                }
              }
            }
          }
        }

        if (dirtyCells.size === 0) return

        ctx.font = `${cellSize}px monospace`
        ctx.fillStyle = color
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"

        dirtyCells.forEach((idx) => {
          const i = Math.floor(idx / cols)
          const j = idx - i * cols
          const x = j * cellSize + halfCell
          const y = i * cellSize + halfCell
          const baseOpacity = inLogoGrid[idx] === 1 ? 0.7 : 0.15
          let opacity = baseOpacity

          if (hasActiveDrips) {
            for (let d = 0; d < drips.length; d += 1) {
              const drip = drips[d]
              if (drip.col === j) {
                const distanceFromDrip = i - drip.currentRow
                if (distanceFromDrip >= -2 && distanceFromDrip <= 8) {
                  const dripOpacity =
                    distanceFromDrip <= 0
                      ? drip.intensity
                      : drip.intensity * Math.max(0, 1 - distanceFromDrip / 8)
                  if (dripOpacity > opacity) opacity = dripOpacity
                }
              }
            }
          }

          let isMouseHighlighted = false
          if (mouse.active) {
            const dx = x - mouse.x
            const dy = y - mouse.y
            const distSq = dx * dx + dy * dy
            if (distSq < MOUSE_RADIUS_SQ) {
              const distance = Math.sqrt(distSq)
              const cellRandom = Math.abs(Math.sin(i * 7.919 + j * 13.371))
              const proximityFactor = 1 - distance / MOUSE_RADIUS
              const lightUpChance = 0.5 + proximityFactor * 0.4
              if (cellRandom < lightUpChance) {
                const intensityRandom = Math.abs(Math.sin(i * 3.141 + j * 2.718))
                const mouseOpacity = 0.6 + intensityRandom * 0.4
                if (mouseOpacity > opacity) opacity = mouseOpacity
                isMouseHighlighted = true
              }
            }
          }

          if (opacity > baseOpacity || isMouseHighlighted) {
            ctx.clearRect(j * cellSize, i * cellSize, cellSize, cellSize)
            ctx.globalAlpha = opacity
            const char = isMouseHighlighted
              ? idx % 2 === 0
                ? "6"
                : "7"
              : PI_DIGITS[idx % piLen]
            ctx.fillText(char, x, y)
          }
        })

        return
      }

      // Initial 2-second staggered reveal path (zero DOM reads, zero string keys)
      ctx.clearRect(0, 0, cssWidth, cssHeight)
      ctx.font = `${cellSize}px monospace`
      ctx.fillStyle = color
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"

      for (let i = 0; i < rows; i += 1) {
        const y = i * cellSize + halfCell
        const rowOffset = i * cols
        for (let j = 0; j < cols; j += 1) {
          const idx = rowOffset + j
          const cellRevealTime = revealTimes[idx]
          if (elapsed >= cellRevealTime) {
            const revealOpacity = Math.min(1, (elapsed - cellRevealTime) / 200)
            let opacity = inLogoGrid[idx] === 1 ? 0.7 : 0.15

            if (enableDripping) {
              for (let d = 0; d < drips.length; d += 1) {
                const drip = drips[d]
                if (drip.col === j) {
                  const distanceFromDrip = i - drip.currentRow
                  if (distanceFromDrip >= -2 && distanceFromDrip <= 8) {
                    const dripOpacity =
                      distanceFromDrip <= 0
                        ? drip.intensity
                        : drip.intensity * Math.max(0, 1 - distanceFromDrip / 8)
                    if (dripOpacity > opacity) opacity = dripOpacity
                  }
                }
              }
            }

            const x = j * cellSize + halfCell
            let isMouseHighlighted = false
            if (mouse.active) {
              const dx = x - mouse.x
              const dy = y - mouse.y
              const distSq = dx * dx + dy * dy
              if (distSq < MOUSE_RADIUS_SQ) {
                const distance = Math.sqrt(distSq)
                const cellRandom = Math.abs(Math.sin(i * 7.919 + j * 13.371))
                const proximityFactor = 1 - distance / MOUSE_RADIUS
                const lightUpChance = 0.5 + proximityFactor * 0.4
                if (cellRandom < lightUpChance) {
                  const intensityRandom = Math.abs(Math.sin(i * 3.141 + j * 2.718))
                  const mouseOpacity = 0.6 + intensityRandom * 0.4
                  if (mouseOpacity > opacity) opacity = mouseOpacity
                  isMouseHighlighted = true
                }
              }
            }

            opacity *= revealOpacity
            if (opacity > 0.05) {
              ctx.globalAlpha = opacity
              const char = isMouseHighlighted
                ? idx % 2 === 0
                  ? "6"
                  : "7"
                : PI_DIGITS[idx % piLen]
              ctx.fillText(char, x, y)
            }
          }
        }
      }
    }

    const renderLoop = (now: number) => {
      animationFrameId = null
      if (!isInView || !isDocumentVisible) {
        lastFrameTime = 0
        return
      }

      drawStaticOrActive(now)

      const isRevealing = !prefersReducedMotion && now - startTime < REVEAL_DURATION
      const shouldContinue = !prefersReducedMotion && (isRevealing || enableDripping)
      if (shouldContinue) {
        animationFrameId = requestAnimationFrame(renderLoop)
      } else {
        lastFrameTime = 0
      }
    }

    const scheduleFrame = () => {
      if (!isInView || !isDocumentVisible) return
      if (animationFrameId !== null) return
      animationFrameId = requestAnimationFrame(renderLoop)
    }

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return

      const nextW = parent.clientWidth
      const nextH = parent.clientHeight
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2)
      if (nextW <= 0 || nextH <= 0) return
      if (nextW === cssWidth && nextH === cssHeight && nextDpr === dpr) return

      cssWidth = nextW
      cssHeight = nextH
      dpr = nextDpr
      cols = Math.ceil(cssWidth / cellSize)
      rows = Math.ceil(cssHeight / cellSize)

      canvas.width = Math.round(cssWidth * dpr)
      canvas.height = Math.round(cssHeight * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const cellCount = rows * cols
      if (revealTimes.length !== cellCount) {
        revealTimes = new Float32Array(cellCount)
        for (let k = 0; k < cellCount; k += 1) {
          revealTimes[k] = Math.random() * REVEAL_DURATION * 0.8
        }
      }

      initDrips(cols)
      rebuildMaskAndBase()
      scheduleFrame()
    }

    rebuildMaskRef.current = () => {
      rebuildMaskAndBase()
      scheduleFrame()
    }

    const resizeObserver = new ResizeObserver(resize)
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement)
    }
    resize()

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting
        if (isInView) {
          scheduleFrame()
        } else {
          cancelScheduledFrame()
        }
      },
      { rootMargin: "100px" },
    )
    intersectionObserver.observe(canvas)

    const handleVisibilityChange = () => {
      isDocumentVisible = !document.hidden
      if (isDocumentVisible) {
        scheduleFrame()
      } else {
        cancelScheduledFrame()
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange)

    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches
      if (prefersReducedMotion) {
        cancelScheduledFrame()
      }
      scheduleFrame()
    }
    reducedMotionQuery.addEventListener("change", handleReducedMotionChange)

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
      mouse.active = true
      scheduleFrame()
    }

    const handleMouseLeave = () => {
      mouse.x = -1000
      mouse.y = -1000
      mouse.active = false
      scheduleFrame()
    }

    canvas.addEventListener("mousemove", handleMouseMove, { passive: true })
    canvas.addEventListener("mouseleave", handleMouseLeave, { passive: true })

    return () => {
      rebuildMaskRef.current = null
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      reducedMotionQuery.removeEventListener("change", handleReducedMotionChange)
      canvas.removeEventListener("mousemove", handleMouseMove)
      canvas.removeEventListener("mouseleave", handleMouseLeave)
      cancelScheduledFrame()
    }
  }, [color, cellSize, enableDripping])

  return <canvas ref={canvasRef} className={className} />
}
