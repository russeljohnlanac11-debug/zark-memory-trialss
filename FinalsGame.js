
const screens = {
    menu: document.getElementById("menuScreen"),
    difficulty: document.getElementById("difficultyScreen"),
    game: document.getElementById("gameScreen"),
    result: document.getElementById("resultScreen")
};

const levels = [
    { name: "TRIAL OF RECALL", pairs: 4, time: 60 },
    { name: "TRIAL OF FOCUS", pairs: 6, time: 50 },
    { name: "TRIAL OF MEMORY", pairs: 8, time: 40 }
];

const symbols = ["◆", "★", "☀", "☂", "♣", "♫", "☯", "✿"];

const difficultyAdjustments = {
    easy: 10,
    medium: 0,
    hard: -10
};

let difficulty = "medium";
let levelIndex = 0;
let score = 0;
let moves = 0;
let matchedPairs = 0;
let timeLeft = 0;

let firstCard = null;
let secondCard = null;
let lockBoard = false;
let gameActive = false;

let timerInterval = null;
let mismatchTimeout = null;

const $ = id => document.getElementById(id);

function showScreen(name) {
    Object.values(screens).forEach(screen => {
        screen.classList.add("hidden");
    });

    screens[name].classList.remove("hidden");
}

function clearTimers() {
    clearInterval(timerInterval);
    clearTimeout(mismatchTimeout);

    timerInterval = null;
    mismatchTimeout = null;
}

function startGame() {
    clearTimers();

    score = 0;
    moves = 0;
    levelIndex = 0;

    startLevel();
}

function startLevel() {
    clearTimers();

    firstCard = null;
    secondCard = null;
    lockBoard = false;
    matchedPairs = 0;
    gameActive = true;

    const level = levels[levelIndex];

    timeLeft = Math.max(
        10,
        level.time + difficultyAdjustments[difficulty]
    );

    $("levelEyebrow").textContent =
        `TRIAL 0${levelIndex + 1} / 03`;

    $("levelName").textContent = level.name;
    $("difficultyLabel").textContent =
        `${difficulty.toUpperCase()} MODE`;

    $("timer").textContent = timeLeft;
    $("timer").classList.remove("urgent");

    $("score").textContent = score.toLocaleString();
    $("moves").textContent = moves;
    $("matches").textContent = `0 / ${level.pairs}`;

    $("progressFill").style.width = "0%";
    $("progressPercent").textContent = "0%";

    buildCards(level.pairs);

    showScreen("game");

    timerInterval = setInterval(tick, 1000);
}

function buildCards(pairCount) {
    const deck = symbols
        .slice(0, pairCount)
        .flatMap((symbol, index) => [
            { symbol, id: `${index}-a` },
            { symbol, id: `${index}-b` }
        ]);

    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    const grid = $("cardGrid");

    grid.innerHTML = "";

    deck.forEach((card, index) => {
        const button = document.createElement("button");

        button.className = "memory-card";
        button.type = "button";
        button.dataset.symbol = card.symbol;
        button.dataset.index = index;

        button.setAttribute(
            "aria-label",
            `Hidden card ${index + 1}`
        );

        button.innerHTML = `
            <span class="card-side card-front">?</span>
            <span class="card-side card-back-face">${card.symbol}</span>
        `;

        button.addEventListener("click", () => {
            flipCard(button);
        });

        grid.appendChild(button);
    });
}

function tick() {
    if (!gameActive) return;

    timeLeft--;

    $("timer").textContent = timeLeft;

    if (timeLeft <= 10) {
        $("timer").classList.add("urgent");
    }

    if (timeLeft <= 0) {
        gameActive = false;

        clearTimers();

        showResult(
            false,
            "TIME IS UP",
            "The clock ran out before you matched every pair."
        );
    }
}

function flipCard(card) {
    if (
        !gameActive ||
        lockBoard ||
        card.classList.contains("flipped") ||
        card.classList.contains("matched")
    ) {
        return;
    }

    card.classList.add("flipped");

    card.setAttribute(
        "aria-label",
        `Revealed ${card.dataset.symbol}`
    );

    if (!firstCard) {
        firstCard = card;
        return;
    }

    secondCard = card;

    moves++;

    $("moves").textContent = moves;

    lockBoard = true;

    if (firstCard.dataset.symbol === secondCard.dataset.symbol) {

        firstCard.classList.add("matched");
        secondCard.classList.add("matched");

        firstCard.disabled = true;
        secondCard.disabled = true;

        score += 100;
        matchedPairs++;

        updateStats();

        resetTurn();

        if (matchedPairs === levels[levelIndex].pairs) {

            gameActive = false;

            clearTimers();

            score += 250;

            if (levelIndex === levels.length - 1) {
                score += 500;

                $("score").textContent = score.toLocaleString();
            }

            mismatchTimeout = setTimeout(() => {

                if (levelIndex < levels.length - 1) {

                    showResult(
                        true,
                        "TRIAL CLEARED",
                        `${levels[levelIndex].name} completed. Your next trial is waiting.`
                    );

                } else {

                    showResult(
                        true,
                        "FINAL VICTORY",
                        "You conquered all three Memory Trials. Excellent work."
                    );

                }

            }, 550);
        }

    } else {

        score -= 10;

        $("score").textContent = score.toLocaleString();

        mismatchTimeout = setTimeout(() => {

            firstCard.classList.remove("flipped");
            secondCard.classList.remove("flipped");

            firstCard.setAttribute("aria-label", "Hidden card");
            secondCard.setAttribute("aria-label", "Hidden card");

            resetTurn();

        }, 850);
    }
}

function updateStats() {
    const level = levels[levelIndex];

    $("score").textContent = score.toLocaleString();

    $("matches").textContent =
        `${matchedPairs} / ${level.pairs}`;

    const percent = Math.round(
        (matchedPairs / level.pairs) * 100
    );

    $("progressFill").style.width = `${percent}%`;

    $("progressPercent").textContent = `${percent}%`;
}

function resetTurn() {
    firstCard = null;
    secondCard = null;
    lockBoard = false;
}

function showResult(won, title, message) {
    gameActive = false;

    clearTimers();

    $("resultIcon").textContent = won ? "✓" : "×";

    $("resultIcon").classList.toggle("loss", !won);

    $("resultEyebrow").textContent = won
        ? (levelIndex === 2
            ? "ALL TRIALS COMPLETED"
            : "LEVEL COMPLETE")
        : "TRIAL FAILED";

    $("resultTitle").textContent = title;
    $("resultMessage").textContent = message;

    $("resultScore").textContent = score.toLocaleString();

    $("resultDetails").innerHTML = `
        <span>LEVEL ${levelIndex + 1} / 3</span>
        <span>${moves} MOVES</span>
        <span>${matchedPairs} MATCHES</span>
    `;

    const primary = $("resultPrimaryBtn");

    if (won && levelIndex === 2) {

        primary.textContent = "PLAY AGAIN →";
        primary.dataset.action = "again";

    } else if (won) {

        primary.textContent = "NEXT LEVEL →";
        primary.dataset.action = "next";

    } else {

        primary.textContent = "RETRY LEVEL →";
        primary.dataset.action = "retry";
    }

    showScreen("result");
}

function returnToMenu() {
    clearTimers();

    gameActive = false;

    showScreen("menu");
}

$("startBtn").addEventListener("click", () => {
    showScreen("difficulty");
});

$("howBtn").addEventListener("click", () => {
    $("howModal").classList.remove("hidden");
});

$("backToMenuBtn").addEventListener("click", returnToMenu);

$("beginBtn").addEventListener("click", startGame);

$("gameMenuBtn").addEventListener("click", returnToMenu);

$("resultMenuBtn").addEventListener("click", returnToMenu);

document.querySelectorAll(".difficulty-card").forEach(card => {

    card.addEventListener("click", () => {

        difficulty = card.dataset.difficulty;

        document.querySelectorAll(".difficulty-card").forEach(item => {
            item.classList.remove("selected");
        });

        card.classList.add("selected");
    });

});

$("resultPrimaryBtn").addEventListener("click", () => {

    const action = $("resultPrimaryBtn").dataset.action;

    if (action === "next") {

        levelIndex++;
        startLevel();

    } else if (action === "retry") {

        startLevel();

    } else {

        startGame();
    }

});

function closeHow() {
    $("howModal").classList.add("hidden");
}

$("closeHowBtn").addEventListener("click", closeHow);

$("gotItBtn").addEventListener("click", closeHow);

$("howModal").addEventListener("click", event => {

    if (event.target === $("howModal")) {
        closeHow();
    }

});

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeHow();
    }

});
