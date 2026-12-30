import json
import sys

from gtts import gTTS


def main():
    request = json.load(sys.stdin.buffer)
    audio = gTTS(request["text"], lang="te", slow=False)
    audio.write_to_fp(sys.stdout.buffer)
    sys.stdout.buffer.flush()


try:
    main()
except Exception as error:
    print(type(error).__name__, file=sys.stderr)
    sys.exit(1)
