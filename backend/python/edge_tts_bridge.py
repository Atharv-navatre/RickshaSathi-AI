import asyncio
import json
import sys
import edge_tts

MAX_TEXT_LENGTH = 1200


async def synthesize_to_stdout(text: str, voice: str, rate: str) -> None:
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate)
    total_bytes = 0
    async for chunk in communicate.stream():
        if chunk.get("type") == "audio":
            data = chunk.get("data")
            if isinstance(data, (bytes, bytearray)) and len(data) > 0:
                sys.stdout.buffer.write(data)
                total_bytes += len(data)

    if total_bytes == 0:
        raise RuntimeError("Edge TTS produced 0 audio bytes.")
    sys.stdout.buffer.flush()


def write_stderr(message: str) -> None:
    sys.stderr.buffer.write((message + "\n").encode("utf-8", errors="replace"))
    sys.stderr.buffer.flush()


def main() -> int:
    try:
        # Always read raw UTF-8 bytes from stdin buffer regardless of Windows code page
        raw_bytes = sys.stdin.buffer.read()
        raw_input = raw_bytes.decode("utf-8")
        payload = json.loads(raw_input)
        text = str(payload.get("text", "")).strip()
        voice = str(payload.get("voice", "")).strip()
        rate = str(payload.get("rate", "+0%")).strip() or "+0%"

        if not text or len(text) > MAX_TEXT_LENGTH:
            write_stderr("Invalid text length.")
            return 2
        if not voice:
            write_stderr("Missing voice identifier.")
            return 2

        asyncio.run(synthesize_to_stdout(text, voice, rate))
        return 0
    except Exception as exc:
        write_stderr(f"Edge TTS synthesis error: {type(exc).__name__}: {exc}")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
