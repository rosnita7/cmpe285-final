const API_URL = "http://localhost:8000";

const getSessionId = () => {
  let sid = localStorage.getItem("sessionId");
  if (!sid) {
    sid = 'sess-' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem("sessionId", sid);
  }
  return sid;
};
const sessionId = getSessionId();

let items = [];
let itemIndex = 0;
let pullStartY = null;
let allResults = [];

const cardStack = document.getElementById("card-stack");
const yesCount = document.getElementById("yes-count");
const noCount = document.getElementById("no-count");
const cardsTab = document.getElementById("cards-tab");
const matchesTab = document.getElementById("matches-tab");
const resultsTab = document.getElementById("results-tab");
const analyticsTab = document.getElementById("analytics-tab");
const cardsView = document.getElementById("cards-view");
const matchesView = document.getElementById("matches-view");
const resultsView = document.getElementById("results-view");
const analyticsView = document.getElementById("analytics-view");

let cardRenderTime = 0;
const resultsList = document.getElementById("results-list");
const matchesList = document.getElementById("matches-list");
const sortSelect = document.getElementById("sort-select");
const pullIndicator = document.getElementById("pull-indicator");
const undoBtn = document.getElementById("undo-btn");

// Fetch initial items
const fetchItems = async () => {
  try {
    const res = await fetch(`${API_URL}/items?session_id=${sessionId}`);
    const data = await res.json();
    items = data;
    renderCard();
  } catch (err) {
    console.error("Failed to fetch items:", err);
    cardStack.innerHTML = "<div class='card-loader'><p>Failed to load items. Is the backend running?</p></div>";
  }
};

let pollInterval = null;

const setView = (view) => {
  cardsView.classList.toggle("active", view === "cards");
  matchesView.classList.toggle("active", view === "matches");
  resultsView.classList.toggle("active", view === "results");
  analyticsView.classList.toggle("active", view === "analytics");
  
  cardsTab.classList.toggle("active", view === "cards");
  matchesTab.classList.toggle("active", view === "matches");
  resultsTab.classList.toggle("active", view === "results");
  analyticsTab.classList.toggle("active", view === "analytics");

  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }

  if (view === "results") {
    refreshResults();
    pollInterval = setInterval(refreshResults, 5000);
  } else if (view === "matches") {
    refreshMatches();
    pollInterval = setInterval(refreshMatches, 5000);
  } else if (view === "analytics") {
    refreshAnalytics();
    pollInterval = setInterval(refreshAnalytics, 5000);
  }
};

const refreshAnalytics = async () => {
  try {
    const res = await fetch(`${API_URL}/analytics`);
    const data = await res.json();
    document.getElementById("analytics-swipes").textContent = data.total_swipes;
    document.getElementById("analytics-sessions").textContent = data.total_sessions;
    document.getElementById("analytics-time").textContent = (data.average_decision_time_ms / 1000).toFixed(1) + "s";
  } catch (err) {
    console.error("Failed to fetch analytics:", err);
  }
};

const refreshMatches = async () => {
  try {
    const res = await fetch(`${API_URL}/matches?session_id=${sessionId}`);
    const data = await res.json();
    
    matchesList.innerHTML = "";
    if (data.length === 0) {
      matchesList.innerHTML = "<p class='hint' style='margin-top: 2rem'>No matches yet! Keep swiping.</p>";
      return;
    }
    
    data.forEach(item => {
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
      matchesList.append(el);
    });
  } catch (err) {
    console.error("Failed to fetch matches:", err);
  }
};

const refreshResults = async () => {
  try {
    const res = await fetch(`${API_URL}/results`);
    const data = await res.json();

    yesCount.textContent = String(data.aggregate.yes);
    noCount.textContent = String(data.aggregate.no);
    allResults = data.items;
    
    renderSortedResults();
  } catch (err) {
    console.error("Failed to fetch results:", err);
  }
};

const renderSortedResults = () => {
  const sortBy = sortSelect.value;
  
  let sorted = [...allResults];
  if (sortBy === "most-loved") {
    sorted.sort((a, b) => b.yes_votes - a.yes_votes);
  } else if (sortBy === "most-passed") {
    sorted.sort((a, b) => b.no_votes - a.no_votes);
  } else if (sortBy === "most-divisive") {
    sorted.sort((a, b) => {
      const totalA = a.yes_votes + a.no_votes;
      const totalB = b.yes_votes + b.no_votes;
      const diffA = Math.abs(a.yes_votes - a.no_votes);
      const diffB = Math.abs(b.yes_votes - b.no_votes);
      const scoreA = totalA === 0 ? -1 : totalA - diffA;
      const scoreB = totalB === 0 ? -1 : totalB - diffB;
      return scoreB - scoreA;
    });
  } else if (sortBy === "least-interacted") {
    sorted.sort((a, b) => (a.yes_votes + a.no_votes) - (b.yes_votes + b.no_votes));
  }

  resultsList.innerHTML = "";
  sorted.forEach(item => {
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
};

sortSelect.addEventListener("change", renderSortedResults);

const renderCard = () => {
  cardStack.innerHTML = "";
  
  // Update undo button state
  undoBtn.disabled = itemIndex === 0;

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
  
  cardRenderTime = Date.now();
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

  const decisionTime = cardRenderTime > 0 ? Date.now() - cardRenderTime : 0;
  
  try {
    await fetch(`${API_URL}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, vote: isYes ? "yes" : "no", session_id: sessionId, decision_time_ms: decisionTime })
    });
  } catch (err) {
    console.error("Failed to cast vote:", err);
  }
};

const undoLastVote = async () => {
  if (itemIndex === 0) return;
  itemIndex -= 1;
  const item = items[itemIndex];
  renderCard();
  
  try {
    await fetch(`${API_URL}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, vote: "undo", session_id: sessionId })
    });
  } catch (err) {
    console.error("Failed to undo vote:", err);
  }
};

const attachSwipeHandlers = (card) => {
  let startX = null;
  let currentX = 0;
  let isDragging = false;

  const handleDragStart = (clientX) => {
    startX = clientX;
    isDragging = true;
    card.style.transition = "none";
  };

  const handleDragMove = (clientX) => {
    if (!isDragging || startX === null) return;
    currentX = clientX - startX;
    const rotate = currentX * 0.05;
    card.style.transform = `translateX(${currentX}px) rotate(${rotate}deg)`;
    
    if (currentX > 50) {
      card.style.boxShadow = "0 10px 30px rgba(16, 185, 129, 0.3)";
    } else if (currentX < -50) {
      card.style.boxShadow = "0 10px 30px rgba(239, 68, 68, 0.3)";
    } else {
      card.style.boxShadow = "0 10px 30px rgba(0,0,0,0.5)";
    }
  };

  const handleDragEnd = () => {
    if (!isDragging || startX === null) return;
    isDragging = false;
    
    card.style.transition = "transform 0.3s ease, opacity 0.3s ease, box-shadow 0.3s ease";
    
    if (currentX > 100) {
      vote(true, card);
    } else if (currentX < -100) {
      vote(false, card);
    } else {
      card.style.transform = "translateX(0) rotate(0deg)";
      card.style.boxShadow = "0 10px 30px rgba(0,0,0,0.5)";
    }
    
    startX = null;
    currentX = 0;
  };

  card.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    card.setPointerCapture(e.pointerId);
    handleDragStart(e.clientX);
  });
  
  card.addEventListener("pointermove", (e) => {
    handleDragMove(e.clientX);
  });
  
  card.addEventListener("pointerup", (e) => {
    if (card.hasPointerCapture(e.pointerId)) {
      card.releasePointerCapture(e.pointerId);
    }
    handleDragEnd();
  });
  
  card.addEventListener("pointercancel", (e) => {
    if (card.hasPointerCapture(e.pointerId)) {
      card.releasePointerCapture(e.pointerId);
    }
    handleDragEnd();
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
undoBtn.addEventListener("click", undoLastVote);

cardsTab.addEventListener("click", () => setView("cards"));
matchesTab.addEventListener("click", () => setView("matches"));
resultsTab.addEventListener("click", () => setView("results"));
analyticsTab.addEventListener("click", () => setView("analytics"));

// Pull down to refresh gesture for cards view using pointer events
cardsView.addEventListener("pointerdown", (e) => {
  if (e.target.closest('.card')) return;
  pullStartY = e.clientY;
});

cardsView.addEventListener("pointermove", (e) => {
  if (pullStartY === null) return;
  const deltaY = e.clientY - pullStartY;
  if (deltaY > 20) {
    pullIndicator.classList.add("visible");
    if (deltaY > 80) {
      pullIndicator.textContent = "Release to see Leaderboard!";
    } else {
      pullIndicator.textContent = "↓ Pull down for Leaderboard ↓";
    }
  } else {
    pullIndicator.classList.remove("visible");
  }
});

const endPull = (e) => {
  if (pullStartY === null) return;
  const deltaY = e ? (e.clientY - pullStartY) : 0;
  if (deltaY > 80) {
    setView("results");
  }
  pullStartY = null;
  pullIndicator.classList.remove("visible");
  pullIndicator.textContent = "↓ Pull down for Leaderboard ↓";
};

cardsView.addEventListener("pointerup", endPull);
cardsView.addEventListener("pointercancel", () => endPull());
cardsView.addEventListener("pointerleave", () => endPull());

// Init
fetchItems();
