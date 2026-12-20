import requests
import json

url = "http://localhost:11434/api/generate"

data = {
    "model": "qwen2.5-coder:7b",
    "prompt": "Explain Django REST Framework.",
    "stream": True
}

response = requests.post(url, json=data, stream=True)
response.raise_for_status()

for line in response.iter_lines():
    if line:
        result = json.loads(line)
        print(result["response"], end="", flush=True)

print()
