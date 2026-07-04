const chatBox = document.getElementById('chat-box');
const textInput = document.getElementById('text-input');
const sendBtn = document.getElementById('send-btn');
const micBtn = document.getElementById('mic-btn');
const speakerBtn = document.getElementById('speaker-btn');
const statusText = document.getElementById('status-text');

// File Upload Elements
const fileUpload = document.getElementById('file-upload');
const filePreviewBox = document.getElementById('file-preview-container');
const imagePreview = document.getElementById('image-preview');
const removeFileBtn = document.getElementById('remove-file-btn');

let currentBase64Image = null;
let voiceEnabled = true;

// Speech Setup
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const rec = new SpeechRecognition();
rec.lang = 'en-US';
const synth = window.speechSynthesis;

// Unlock Audio on iOS Safari (Requires a user click to initialize)
function unlockAudio() {
    if(synth.getVoices().length === 0) {
        let dummy = new SpeechSynthesisUtterance('');
        dummy.volume = 0;
        synth.speak(dummy);
    }
}
document.body.addEventListener('click', unlockAudio, { once: true });

speakerBtn.onclick = () => {
    voiceEnabled = !voiceEnabled;
    speakerBtn.className = voiceEnabled ? "icon-btn active" : "icon-btn";
    if(!voiceEnabled) synth.cancel(); // Stop talking if muted
};

// Handle File Attachments
fileUpload.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            currentBase64Image = event.target.result;
            imagePreview.src = currentBase64Image;
            filePreviewBox.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
});

removeFileBtn.onclick = () => {
    currentBase64Image = null;
    fileUpload.value = "";
    filePreviewBox.classList.add('hidden');
};

function addMessage(sender, text, img = null) {
    const div = document.createElement('div');
    div.className = `msg ${sender === 'Akki' ? 'user-msg' : 'ai-msg'}`;
    
    // If user sent an image, show it in the chat bubble
    if (img && sender === 'Akki') {
        const imgTag = document.createElement('img');
        imgTag.src = img;
        div.appendChild(imgTag);
        const br = document.createElement('br');
        div.appendChild(br);
    }

    if (sender === 'Akki') {
        div.append(text);
    } else {
        const words = text.split(' ');
        words.forEach((word, i) => {
            const span = document.createElement('span');
            span.className = 'word-anim';
            span.innerHTML = word + '&nbsp;';
            span.style.animationDelay = `${i * 0.02}s`; 
            div.appendChild(span);
        });
    }
    
    chatBox.appendChild(div);
    chatBox.scrollTo({ top: chatBox.scrollHeight, behavior: 'smooth' });
}

async function transmitData(msg, imgData) {
    statusText.innerText = "IKKA is thinking...";
    
    try {
        const payload = { message: msg };
        if (imgData) payload.image = imgData;

        const res = await fetch('/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        
        statusText.innerText = "Connected to Global Matrix";
        addMessage('Ikka', data.reply);

        // Robust TTS Execution
        if (voiceEnabled) {
            // Remove markdown symbols (* or #) before speaking for a cleaner voice
            const cleanText = data.reply.replace(/[*#]/g, '');
            const utterance = new SpeechSynthesisUtterance(cleanText);
            
            // Try to find a good English voice
            const voices = synth.getVoices();
            const preferredVoice = voices.find(v => v.lang.includes('en-GB') || v.lang.includes('en-US'));
            if(preferredVoice) utterance.voice = preferredVoice;
            
            utterance.rate = 1.05; // Slightly faster, more natural
            synth.speak(utterance);
        }

    } catch (e) {
        statusText.innerText = "Network Error";
        addMessage('Ikka', 'Connection failed. Please check your internet.');
    }
}

function handleSend() {
    const text = textInput.value;
    if (text.trim() === '' && !currentBase64Image) return;

    addMessage('Akki', text, currentBase64Image);
    transmitData(text, currentBase64Image);
    
    // Clear inputs after sending
    textInput.value = '';
    removeFileBtn.click();
}

sendBtn.onclick = handleSend;
textInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') handleSend(); });

// Voice Dictation
micBtn.onmousedown = micBtn.ontouchstart = (e) => {
    e.preventDefault(); // Prevent double triggering on mobile
    micBtn.classList.add('listening');
    statusText.innerText = "Listening to your voice...";
    rec.start();
};

rec.onresult = (e) => {
    const text = e.results[0][0].transcript;
    textInput.value = text;
};

rec.onend = () => {
    micBtn.classList.remove('listening');
    statusText.innerText = "Connected to Global Matrix";
};