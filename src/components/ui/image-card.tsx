"use client"

import { useState } from "react"
import Image from "next/image"
import { Card } from "@/components/ui/card"
import { isOptimizableImageUrl } from "@/lib/image"
import { cn } from "@/lib/utils"

interface ImageCardProps {
  image: string
  alt: string
  fallbackImage?: string
  aspectRatio?: string
  blurHeight?: string
  gradientColors?: {
    from: string
    via: string
    to: string
  }
  tags?: string[]
  topContent?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export function ImageCard({
  image,
  alt,
  fallbackImage,
  aspectRatio = "aspect-[22/25]",
  blurHeight = "40%",
  gradientColors = {
    from: "from-black/60",
    via: "via-black/20",
    to: "to-transparent",
  },
  tags,
  topContent,
  children,
  className,
}: ImageCardProps) {
  const [imgSrc, setImgSrc] = useState(image)
  const [hasError, setHasError] = useState(false)
  const [bypassOptimizer, setBypassOptimizer] = useState(false)
  const [prevImage, setPrevImage] = useState(image)

  // Re-sync from props when `image` changes, without a post-paint effect
  // (see https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes)
  if (image !== prevImage) {
    setPrevImage(image)
    setImgSrc(image)
    setHasError(false)
    setBypassOptimizer(false)
  }

  const isDarkGradient = gradientColors.from.includes("black")
  const rgb = isDarkGradient ? "0, 0, 0" : "255, 255, 255"
  const unoptimized = bypassOptimizer || !isOptimizableImageUrl(imgSrc)

  const handleError = () => {
    if (!unoptimized) {
      setBypassOptimizer(true)
      return
    }
    if (fallbackImage && !hasError) {
      setImgSrc(fallbackImage)
      setHasError(true)
    }
  }
  const blurPct = Number.parseFloat(blurHeight) || 40
  const blurMaskStart = Math.max(0, 100 - blurPct)
  const blurMask = `linear-gradient(to bottom, rgba(0,0,0,0) ${blurMaskStart}%, rgba(0,0,0,1) 100%)`

  return (
    <Card
      className={cn(
        "group relative overflow-hidden cursor-pointer w-full",
        aspectRatio,
        className,
      )}
    >
      {/* Background Image + static masked blur copy (avoids live per-frame backdrop-filter lag) */}
      <div className="absolute inset-0 transition-transform duration-300 ease-out group-hover:scale-[1.02]">
        <Image
          src={imgSrc}
          alt={alt}
          fill
          className="object-cover"
          sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 420px"
          quality={90}
          onError={handleError}
          unoptimized={unoptimized}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            maskImage: blurMask,
            WebkitMaskImage: blurMask,
          }}
        >
          <Image
            src={imgSrc}
            alt=""
            fill
            className="object-cover scale-[1.04] blur-[8px]"
            sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 420px"
            quality={90}
            unoptimized={unoptimized}
          />
        </div>
      </div>

      {/* Original gradient overlay for text readability */}
      <div
        className="absolute inset-0 pointer-events-none z-15"
        style={{
          background: `linear-gradient(to bottom,
            rgba(${rgb}, 0) 0%,
            rgba(${rgb}, 0.1) 50%,
            rgba(${rgb}, 0.6) 80%,
            rgba(${rgb}, 0.8) 100%)`,
        }}
      />

      {/* Tags or Top Content */}
      {(tags || topContent) && (
        <div className="absolute top-6 left-6 right-6 z-20 flex flex-wrap gap-2">
          {tags?.map((tag) => (
            <span
              key={tag}
              className="px-3 py-1 text-xs font-medium rounded-full bg-primary text-white font-mono uppercase border"
            >
              {tag}
            </span>
          ))}
          {topContent}
        </div>
      )}

      {/* Content Overlay */}
      <div className="absolute inset-0 flex flex-col justify-end p-6 z-20">
        {children}
      </div>
    </Card>
  )
}

