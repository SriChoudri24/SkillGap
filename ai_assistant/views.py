from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.shortcuts import render
import requests

@api_view(["POST"])
def chat(request):
    user_input = request.data.get("user_input", "")
    response_data = {
        "model": "qwen2.5-coder:7b",
        "prompt": user_input,
        "stream": False,
    }
    ollama_response=requests.post("http://localhost:11434/api/generate", json=response_data)
    result = ollama_response.json()

    
    return Response({
        "response": result.get("response", "")
    })