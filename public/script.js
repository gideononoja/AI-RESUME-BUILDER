// 🔹 Send message (with fake chatbot reply if no backend)
async function sendMessage() {
  const input = document.getElementById("message");
  const text = input.value.trim();
  if (!text) return;

  addMessage("You: " + text, "user");
  input.value = "";

  try {
    // Try sending to backend
    const res = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });

    if (!res.ok) throw new Error("Server error");
    const data = await res.json();

    if (data.answer) {
      showTyping("Bot");
      setTimeout(() => {
        removeTyping();
        addMessage("Bot: " + data.answer, "bot");
      }, 1000);
      return;
    }
  } catch (err) {
    // Fake AI replies when backend not available
    let botReply = "Sorry, I didn’t quite understand that. Can you rephrase? 🤔";
    const lower = text.toLowerCase();

    // 🔹 GREETINGS
    if (lower.includes("hello") || lower.includes("hi") || lower.includes("hey")) {
      botReply = "Hello! 👋 Welcome to our food store. How can I help you today?";
    }
    // 🔹 PRODUCT INQUIRIES
    else if (lower.includes("rice")) {
      botReply = "Our Rice is ₦4,200 per kg. We also sell 50kg bags at discounted prices.";
    } else if (lower.includes("beans")) {
      botReply = "We have Beans for ₦18,000 per 50kg bag. Very fresh and high quality! 🌱";
    } else if (lower.includes("yam")) {
      botReply = "Yam is ₦1,200 per tuber. Perfect for yam porridge or fried yam 😋.";
    } else if (lower.includes("oil") || lower.includes("vegetable oil")) {
      botReply = "Vegetable Oil is ₦10,000 for 25 liters 🛢️.";
    } else if (lower.includes("chicken")) {
      botReply = "Chicken costs ₦3,500 per kg 🍗.";
    } else if (lower.includes("fish")) {
      botReply = "Yes! We have fresh fish 🐟. Price depends on size, usually ₦2,500–₦5,000.";
    } else if (lower.includes("products") || lower.includes("price") || lower.includes("list")) {
      botReply = "Here’s a quick list of our products:\n- Rice ₦4,200/kg\n- Beans ₦18,000 (50kg)\n- Yam ₦1,200/tuber\n- Vegetable Oil ₦10,000 (25L)\n- Chicken ₦3,500/kg\n- Fish ₦2,500–₦5,000/kg";
    }
    // 🔹 DELIVERY
    else if (lower.includes("deliver") || lower.includes("delivery")) {
      botReply = "Yes 🚚! We deliver within Lagos and nearby areas. Delivery fee depends on distance.";
    }
    // 🔹 PAYMENT
    else if (lower.includes("pay") || lower.includes("payment") || lower.includes("method")) {
      botReply = "We accept Bank Transfer, Card Payments 💳, and Cash on Delivery 💵.";
    }
    // 🔹 STORE HOURS
    else if (lower.includes("open") || lower.includes("time") || lower.includes("hours")) {
      botReply = "Our store is open Monday–Saturday ⏰ from 8:00 AM to 6:00 PM.";
    }
    // 🔹 LOCATION
    else if (lower.includes("where") || lower.includes("location") || lower.includes("address")) {
      botReply = "We are located in Lagos, Nigeria 🇳🇬. You can also order online.";
    }
    // 🔹 THANKS
    else if (lower.includes("thank")) {
      botReply = "You're welcome! 🙌 Anything else I can help you with?";
    }
    // 🔹 COMPLAINTS
    else if (lower.includes("bad") || lower.includes("complain") || lower.includes("issue")) {
      botReply = "I’m sorry to hear that 😔. Could you please describe the problem so we can fix it quickly?";
    }
    // 🔹 GOODBYE
    else if (lower.includes("bye") || lower.includes("goodnight") || lower.includes("goodbye")) {
      botReply = "Goodbye 👋! Thanks for visiting our store. Have a great day!";
    }

    // Typing effect before showing reply
    showTyping("Bot");
    setTimeout(() => {
      removeTyping();
      addMessage("Bot: " + botReply, "bot");
    }, 1000);
  }
}

// 🔹 Add message to chat box
function addMessage(text, sender) {
  const chatBox = document.getElementById("chat-box");
  const div = document.createElement("div");
  div.className = `message ${sender}`;
  div.innerText = text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

// 🔹 Show typing indicator
function showTyping(sender) {
  const chatBox = document.getElementById("chat-box");
  const typingDiv = document.createElement("div");
  typingDiv.className = "typing";
  typingDiv.id = "typing";
  typingDiv.innerText = sender + " is typing...";
  chatBox.appendChild(typingDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
}

// 🔹 Remove typing indicator
function removeTyping() {
  const typingDiv = document.getElementById("typing");
  if (typingDiv) typingDiv.remove();
}

// 🔹 Switch between sections
function showSection(id) {
  document.querySelectorAll(".section").forEach(sec => sec.style.display = "none");
  document.getElementById(id).style.display = "block";
}
