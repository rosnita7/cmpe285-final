const items = [
  { title: "Milo", subtitle: "Adoptable shepherd mix · 2 years old" },
  { title: "Luna", subtitle: "Adoptable tabby cat · 1 year old" },
  { title: "Coco", subtitle: "Adoptable rabbit · litter trained" },
  { title: "Rocky", subtitle: "Adoptable husky mix · very active" }
];

const aggregateTotals = {
  yes: 14,
  no: 6
};

const cardStack = document.getElementById("card-stack");
const yesCount = document.getElementById("yes-count");
const noCount = document.getElementById("no-count");
const cardsTab = document.getElementById("cards-tab");
const resultsTab = document.getElementById("results-tab");
const cardsView = document.getElementById("cards-view");
const resultsView = document.getElementById("results-view");

let itemIndex = 0;
let pullStartY = null;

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

const refreshResults = () => {
  yesCount.textContent = String(aggregateTotals.yes);
  noCount.textContent = String(aggregateTotals.no);
};

const renderCard = () => {
  cardStack.innerHTML = "";
  if (itemIndex >= items.length) {
    const done = document.createElement("div");
    done.className = "card";
    done.innerHTML = "<h2>Done 🎉</h2><p>No more items in this scaffold.</p>";
    cardStack.append(done);
    return;
  }

  const item = items[itemIndex];
  const card = document.createElement("article");
  card.className = "card";
  card.innerHTML = `<h2>${item.title}</h2><p>${item.subtitle}</p>`;
  attachSwipeHandlers(card);
  cardStack.append(card);
};

const vote = (isYes, card = null) => {
  aggregateTotals[isYes ? "yes" : "no"] += 1;
  itemIndex += 1;
  if (card) {
    card.classList.add(isYes ? "exiting-right" : "exiting-left");
    setTimeout(renderCard, 190);
  } else {
    renderCard();
  }
};

const attachSwipeHandlers = (card) => {
  let startX = null;

  card.addEventListener("touchstart", (event) => {
    startX = event.changedTouches[0].clientX;
  });

  card.addEventListener("touchend", (event) => {
    if (startX === null) {
      return;
    }
    const deltaX = event.changedTouches[0].clientX - startX;
    if (deltaX > 65) {
      vote(true, card);
    } else if (deltaX < -65) {
      vote(false, card);
    }
    startX = null;
  });
};

document.getElementById("yes-btn").addEventListener("click", () => vote(true));
document.getElementById("no-btn").addEventListener("click", () => vote(false));
document.getElementById("back-to-cards").addEventListener("click", () => setView("cards"));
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
  if (deltaY > 80) {
    setView("results");
  }
  pullStartY = null;
});

refreshResults();
renderCard();
