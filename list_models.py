import os
import requests
import json

api_key = "AIzaSyDz_j-ogYtSfQwijd2CDmt21VO7QlfiF_8"
url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"

response = requests.get(url)
if response.status_code == 200:
    models = response.json().get('models', [])
    for m in models:
        print(f"Model ID: {m.get('name')} | Supported Generation Methods: {m.get('supportedGenerationMethods')}")
else:
    print("Error:", response.status_code, response.text)
