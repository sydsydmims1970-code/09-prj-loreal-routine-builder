# Project 9: L'Oréal Routine Builder

Browse products by category, save a selection in the browser, and ask an AI advisor to build a routine using those products. Product descriptions are available on each product card, and follow-up questions use the full conversation history.

## Connect the class Cloudflare Worker

The browser sends a `messages` array to the class-hosted Cloudflare Worker. It does not call OpenAI directly, and no API key belongs in this project.

1. Get the Worker URL provided by your instructor.
2. In `script.js`, replace the example `WORKER_URL` with that URL.
3. Confirm the Worker accepts a JSON request with a `messages` array and returns the usual chat-completion response shape: `choices[0].message.content`.

The starter does not include an actual Worker URL or credentials. Do not deploy a Worker with an API key in this frontend repository; the key must stay in the Worker's secure environment.

## Run locally

Open the project through a local web server or Codespace preview so the browser can load `products.json`. Choose a category, add products, and generate a routine. Selected products are saved in local storage on that browser.
