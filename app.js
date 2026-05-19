const API_URL = "http://localhost:8000";

let items = [];
let itemIndex = 0;
let pullStartY = null;

const cardStack = document.getElementById("card-stack");
const yesCount = document.getElementById("yes-count");
const noCount = document.getElementById("no-count");
const cardsTab = document.getElementById("cards-tab");
const resultsTab = document.getElementById("results-tab");
const cardsView = document.getElementById("cards-view");
const resultsView = document.getElementById("results-view");
const resultsList = document.getElementById("results-list");

// Fetch initial items
const fetchItems = async () => {
  try {
    const res = await fetch(`${API_URL}/items`);
    const data = await res.json();
    items = data;
    renderCard();
  } catch (err) {
    console.error("Failed to fetch items:", err);
    cardStack.innerHTML = "<div class='card-loader'><p>Failed to load items. Is the backend running?</p></div>";
  }
};

const setView = (view) => {
  const cardsActive = view === "cards";
  cardsView.classList.toggle("active", cardsActive);
  resultsView.classList.toggle("active", !cardsActive);
  cardsTab.classList.toggle("active", cardsActive);
  resultsTab.classList.toggle("active", !cardsActive);
  if (!cardsActive) {
    refreshResults();
  }
};

const refreshResults = async () => {
  try {
    const res = await fetch(`${API_URL}/results`);
    const data = await res.json();

    yesCount.textContent = String(data.aggregate.yes);
    noCount.textContent = String(data.aggregate.no);

    resultsList.innerHTML = "";
    data.items.forEach(item => {
      const el = document.createElement("div");
      el.className = "result-item";
      el.innerHTML = `
        <div class="result-item-img" style="background-image: url('${item.image_url || 'https://picsum.photos/80/80'}')"></div>
        <div class="result-item-info">
          <div class="result-item-title">${item.title}</div>
          <div class="result-item-stats">
            <span class="result-yes">Loves: ${item.yes_votes}</span>
            <span class="result-no">Passes: ${item.no_votes}</span>
          </div>
        </div>
      `;
      resultsList.append(el);
    });
  } catch (err) {
    console.error("Failed to fetch results:", err);
  }
};

const renderCard = () => {
  cardStack.innerHTML = "";
  if (itemIndex >= items.length) {
    const done = document.createElement("div");
    done.className = "card";
    done.innerHTML = `
      <div class="card-loader">
        <h2>All Done! 🎉</h2>
        <p>You've voted on all masterpieces.</p>
        <button onclick="document.getElementById('results-tab').click()" style="margin-top:20px; padding: 10px 20px; background: var(--accent-color); color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600;">View Leaderboard</button>
      </div>
    `;
    cardStack.append(done);
    return;
  }

  const item = items[itemIndex];
  const card = document.createElement("article");
  card.className = "card";
  card.innerHTML = `
    <div class="card-image" style="background-image: url('${item.image_url}')"></div>
    <div class="card-content">
      <h2>${item.title}</h2>
      <p>${item.subtitle}</p>
    </div>
  `;
  attachSwipeHandlers(card);
  cardStack.append(card);
};

const vote = async (isYes, card = null) => {
  if (itemIndex >= items.length) return;
  const item = items[itemIndex];

  if (card) {
    card.classList.add(isYes ? "exiting-right" : "exiting-left");
    setTimeout(() => {
      itemIndex += 1;
      renderCard();
    }, 300);
  } else {
    itemIndex += 1;
    renderCard();
  }

  try {
    await fetch(`${API_URL}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, vote: isYes ? "yes" : "no" })
    });
  } catch (err) {
    console.error("Failed to cast vote:", err);
  }
};

const attachSwipeHandlers = (card) => {
  let startX = null;
  let currentX = 0;

  card.addEventListener("touchstart", (event) => {
    startX = event.changedTouches[0].clientX;
    card.style.transition = "none";
  });

  card.addEventListener("touchmove", (event) => {
    if (startX === null) return;
    currentX = event.changedTouches[0].clientX - startX;
    const rotate = currentX * 0.05;
    card.style.transform = `translateX(${currentX}px) rotate(${rotate}deg)`;
    
    // Add visual hint based on threshold
    if (currentX > 50) {
      card.style.boxShadow = "0 10px 30px rgba(16, 185, 129, 0.3)";
    } else if (currentX < -50) {
      card.style.boxShadow = "0 10px 30px rgba(239, 68, 68, 0.3)";
    } else {
      card.style.boxShadow = "0 10px 30px rgba(0,0,0,0.5)";
    }
  });

  card.addEventListener("touchend", (event) => {
    if (startX === null) return;
    
    card.style.transition = "transform 0.3s ease, opacity 0.3s ease, box-shadow 0.3s ease";
    
    if (currentX > 100) {
      vote(true, card);
    } else if (currentX < -100) {
      vote(false, card);
    } else {
      // Snap back
      card.style.transform = "translateX(0) rotate(0deg)";
      card.style.boxShadow = "0 10px 30px rgba(0,0,0,0.5)";
    }
    
    startX = null;
    currentX = 0;
  });
};

document.getElementById("yes-btn").addEventListener("click", () => {
  const currentCard = cardStack.querySelector(".card:not(.exiting-right):not(.exiting-left)");
  if (currentCard) vote(true, currentCard);
});
document.getElementById("no-btn").addEventListener("click", () => {
  const currentCard = cardStack.querySelector(".card:not(.exiting-right):not(.exiting-left)");
  if (currentCard) vote(false, currentCard);
});

cardsTab.addEventListener("click", () => setView("cards"));
resultsTab.addEventListener("click", () => setView("results"));

cardsView.addEventListener("touchstart", (event) => {
  pullStartY = event.changedTouches[0].clientY;
});

cardsView.addEventListener("touchend", (event) => {
  if (pullStartY === null) {
    return;
  }
  const deltaY = event.changedTouches[0].clientY - pullStartY;
  if (deltaY > 80) { // pull down
    setView("results");
  }
  pullStartY = null;
});

// Init
fetchItems();
