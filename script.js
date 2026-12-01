// Add your class Cloudflare Worker URL here. Never put an API key in this file.
const WORKER_URL = "https://bitter-snow-a6ad.sydsydmims1970.workers.dev/";
const STORAGE_KEY = "loreal-routine-selected-products";

const categoryFilter = document.getElementById("categoryFilter");
const productsContainer = document.getElementById("productsContainer");
const selectedProductsList = document.getElementById("selectedProductsList");
const selectedCount = document.getElementById("selectedCount");
const clearSelectionButton = document.getElementById("clearSelection");
const generateRoutineButton = document.getElementById("generateRoutine");
const chatForm = document.getElementById("chatForm");
const chatWindow = document.getElementById("chatWindow");
const userInput = document.getElementById("userInput");
const sendButton = document.getElementById("sendBtn");
const appStatus = document.getElementById("appStatus");

let products = [];
let selectedProductIds = [];
let conversation = [];
let requestInProgress = false;

// Escape product data before inserting it into HTML.
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const characters = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return characters[character];
  });
}

function showStatus(message) {
  appStatus.textContent = message;
  appStatus.hidden = message === "";
}

// Load the saved product IDs so the selection survives a page reload.
function loadSavedSelection() {
  try {
    const savedSelection = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(savedSelection)) {
      throw new Error("Saved product selection must be a list.");
    }

    selectedProductIds = savedSelection.map(String);
  } catch (error) {
    console.error("Could not read the saved product selection:", error);
    showStatus("Your saved selection could not be read. You can make a new selection.");
    selectedProductIds = [];
  }
}

function saveSelection() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedProductIds));
  } catch (error) {
    console.error("Could not save the product selection:", error);
    showStatus("Your selection is visible, but this browser could not save it.");
  }
}

// Create the product cards for the category the user selected.
function displayProducts(category) {
  const matchingProducts = products.filter(
    (product) => product.category === category
  );

  if (matchingProducts.length === 0) {
    productsContainer.innerHTML =
      '<p class="placeholder-message">No products found in this category.</p>';
    return;
  }

  productsContainer.innerHTML = matchingProducts
    .map((product) => {
      const isSelected = selectedProductIds.includes(String(product.id));
      return `
        <article class="product-card${isSelected ? " is-selected" : ""}">
          <button
            class="product-select"
            type="button"
            data-product-id="${escapeHTML(product.id)}"
            aria-pressed="${isSelected}"
          >
            <span class="product-image-wrap">
              <img src="${escapeHTML(product.image)}" alt="" loading="lazy">
              <span class="selection-mark" aria-hidden="true">
                <i class="fa-solid ${isSelected ? "fa-check" : "fa-plus"}"></i>
              </span>
            </span>
            <span class="product-info">
              <span class="product-brand">${escapeHTML(product.brand)}</span>
              <span class="product-name">${escapeHTML(product.name)}</span>
              <span class="product-action">${isSelected ? "Added to your edit" : "Add to your edit"}</span>
            </span>
          </button>
          <details class="product-details">
            <summary>About this product</summary>
            <p>${escapeHTML(product.description)}</p>
          </details>
        </article>
      `;
    })
    .join("");
}

// Keep the selected list, product cards, and saved selection in sync.
function updateSelectedProducts() {
  const selectedProducts = products.filter((product) =>
    selectedProductIds.includes(String(product.id))
  );

  selectedProductIds = selectedProducts.map((product) => String(product.id));
  selectedCount.textContent = `(${selectedProducts.length})`;
  clearSelectionButton.disabled = selectedProducts.length === 0;
  generateRoutineButton.disabled = selectedProducts.length === 0 || requestInProgress;

  if (selectedProducts.length === 0) {
    selectedProductsList.innerHTML =
      '<p class="empty-selection">Your edit is waiting to take shape. Add a product above.</p>';
  } else {
    selectedProductsList.innerHTML = selectedProducts
      .map(
        (product) => `
          <div class="selected-product">
            <span>${escapeHTML(product.brand)} · ${escapeHTML(product.name)}</span>
            <button
              type="button"
              class="remove-product"
              data-remove-id="${escapeHTML(product.id)}"
              aria-label="Remove ${escapeHTML(product.name)}"
            >Remove</button>
          </div>
        `
      )
      .join("");
  }

  saveSelection();
  if (categoryFilter.value) {
    displayProducts(categoryFilter.value);
  }
}

function addChatMessage(role, content) {
  const message = document.createElement("div");
  message.className = `chat-message ${role}`;
  message.textContent = content;
  chatWindow.append(message);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function setRequestState(isBusy) {
  requestInProgress = isBusy;
  generateRoutineButton.disabled =
    isBusy || selectedProductIds.length === 0;
  userInput.disabled = isBusy || conversation.length === 0;
  sendButton.disabled = isBusy || conversation.length === 0;
  generateRoutineButton.classList.toggle("is-loading", isBusy);
}

// Send the complete conversation to the class Worker and show its reply.
async function sendToWorker(messages) {
  if (WORKER_URL.includes("your-subdomain")) {
    throw new Error(
      "Add your class Cloudflare Worker URL in script.js before using the AI advisor."
    );
  }

  const response = await fetch(WORKER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });

  if (!response.ok) {
    throw new Error(`The AI service returned an error (${response.status}).`);
  }

  const data = await response.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (typeof reply !== "string" || reply.trim() === "") {
    throw new Error("The AI service returned an unexpected response.");
  }

  return reply;
}

// Load product data and connect previously saved IDs to the real products.
async function initialize() {
  loadSavedSelection();

  try {
    const response = await fetch("products.json");
    if (!response.ok) {
      throw new Error(`Product data could not be loaded (${response.status}).`);
    }

    const data = await response.json();
    if (!Array.isArray(data.products)) {
      throw new Error("Product data is not in the expected format.");
    }

    products = data.products;
    updateSelectedProducts();
    productsContainer.innerHTML =
      '<p class="placeholder-message">Choose a category to explore the collection.</p>';
  } catch (error) {
    console.error("Could not load products:", error);
    productsContainer.innerHTML =
      '<p class="placeholder-message">Products could not be loaded. Please refresh and try again.</p>';
    showStatus(error.message);
  }
}

categoryFilter.addEventListener("change", () => {
  displayProducts(categoryFilter.value);
});

productsContainer.addEventListener("click", (event) => {
  const selectButton = event.target.closest(".product-select");
  if (!selectButton) return;

  const productId = selectButton.dataset.productId;
  if (selectedProductIds.includes(productId)) {
    selectedProductIds = selectedProductIds.filter((id) => id !== productId);
  } else {
    selectedProductIds.push(productId);
  }
  updateSelectedProducts();
});

selectedProductsList.addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove-id]");
  if (!removeButton) return;

  selectedProductIds = selectedProductIds.filter(
    (id) => id !== removeButton.dataset.removeId
  );
  updateSelectedProducts();
});

clearSelectionButton.addEventListener("click", () => {
  selectedProductIds = [];
  updateSelectedProducts();
});

generateRoutineButton.addEventListener("click", async () => {
  const selectedProducts = products
    .filter((product) => selectedProductIds.includes(String(product.id)))
    .map(({ name, brand, category, description }) => ({
      name,
      brand,
      category,
      description,
    }));

  if (selectedProducts.length === 0 || requestInProgress) return;

  chatWindow.replaceChildren();
  conversation = [
    {
      role: "system",
      content:
        "You are a thoughtful beauty advisor. Build practical routines using the user's selected products and their provided product details. Ask clarifying questions when helpful. Keep advice to skincare, haircare, makeup, fragrance, and related beauty topics; politely decline unrelated requests. Do not diagnose medical conditions, and suggest consulting a qualified professional for medical concerns.",
    },
    {
      role: "user",
      content: `Create a personalized routine using only these selected products. Include the order and how to use them, and mention any useful precautions:\n${JSON.stringify(
        selectedProducts,
        null,
        2
      )}`,
    },
  ];

  addChatMessage("assistant", "Putting your personalized routine together…");
  setRequestState(true);
  showStatus("");

  try {
    const reply = await sendToWorker(conversation);
    conversation.push({ role: "assistant", content: reply });
    chatWindow.replaceChildren();
    addChatMessage("assistant", reply);
    userInput.disabled = false;
    sendButton.disabled = false;
    userInput.focus();
  } catch (error) {
    console.error("Could not generate the routine:", error);
    chatWindow.replaceChildren();
    addChatMessage("assistant", error.message);
    conversation = [];
  } finally {
    setRequestState(false);
  }
});

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = userInput.value.trim();
  if (!question || conversation.length === 0 || requestInProgress) return;

  conversation.push({ role: "user", content: question });
  addChatMessage("user", question);
  userInput.value = "";
  setRequestState(true);

  try {
    const reply = await sendToWorker(conversation);
    conversation.push({ role: "assistant", content: reply });
    addChatMessage("assistant", reply);
  } catch (error) {
    // Keep failed questions out of the history sent with the next request.
    conversation.pop();
    console.error("Could not send the follow-up question:", error);
    addChatMessage("assistant", error.message);
  } finally {
    setRequestState(false);
    if (conversation.length > 0) userInput.focus();
  }
});

initialize();
