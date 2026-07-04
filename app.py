from flask import Flask, render_template, request, jsonify
import os
import traceback
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

app = Flask(__name__)
client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

# Updated System Instruction
SYSTEM_INSTRUCTION = """
You are IKKA, an incredibly advanced, friendly, and 'crazy smart' AI assistant.
You know about everything: studies, weather, coding, the universe, and daily life.
Always be highly interactive, engaging, and provide clear, structured answers. 
This is a test project by Akki.
"""

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/chat", methods=["POST"])
def chat():
    try:
        data = request.json or {}
        user_input = data.get("message", "").strip()
        image_data = data.get("image") 
        
        if not user_input and not image_data:
            return jsonify({"reply": "I need some input to process!"}), 400

        # IF A FILE (IMAGE) IS ATTACHED -> Use Vision Model
        if image_data and "base64," in image_data:
            img_b64 = image_data.split("base64,")[1]
            prompt = user_input if user_input else "Analyze this image in detail."
            
            response = client.chat.completions.create(
                model="llama-3.2-11b-vision-preview",
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": f"{SYSTEM_INSTRUCTION}\n\nUser asks: {prompt}"},
                            {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{img_b64}"}}
                        ]
                    }
                ],
            )
        # IF ONLY TEXT/VOICE IS USED -> Use Ultra-Fast Text Model
        else:
            response = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": SYSTEM_INSTRUCTION},
                    {"role": "user", "content": user_input}
                ],
            )
            
        reply_text = response.choices[0].message.content
        return jsonify({"reply": reply_text})
    
    except Exception as e:
        print("Backend Error:")
        traceback.print_exc()
        return jsonify({"reply": "My core servers are temporarily busy. Try again!"}), 500

if __name__ == "__main__":
    app.run(debug=True)