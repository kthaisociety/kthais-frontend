import { useMutation } from "@tanstack/react-query";
import { API_URL } from "@/config";
import type {
  ContactMessageInput,
  ContactMessageResponse,
} from "@/types/contact";

const FALLBACK_ERROR = "Couldn't send your message. Please try again.";

function toVisitorError(error: unknown): Error {
  if (error instanceof TypeError) {
    return new Error(FALLBACK_ERROR);
  }
  if (error instanceof Error && error.message.trim()) {
    const message = error.message.trim();
    if (/^failed to fetch$/i.test(message) || /^networkerror/i.test(message)) {
      return new Error(FALLBACK_ERROR);
    }
    return error;
  }
  return new Error(FALLBACK_ERROR);
}

async function submitContactMessage(
  input: ContactMessageInput,
): Promise<ContactMessageResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch (error) {
    throw toVisitorError(error);
  }

  const data = (await response.json().catch(() => null)) as
    | ContactMessageResponse
    | { error?: string }
    | null;

  if (!response.ok) {
    const message =
      data && "error" in data && data.error
        ? data.error
        : FALLBACK_ERROR;
    throw new Error(message);
  }

  if (!data || !("status" in data)) {
    throw new Error(FALLBACK_ERROR);
  }

  return data;
}

export function useSubmitContactMessage() {
  return useMutation({
    mutationFn: submitContactMessage,
  });
}
