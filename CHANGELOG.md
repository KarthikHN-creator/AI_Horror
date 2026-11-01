# Changelog

## v1 initial implementation
- Created a React/Vite client and Express API with an offline mock case, warning gate, staged evidence, hints, accusation, surrender, and public results.
- Deviation: MongoDB and Gemini are configured as optional integrations; offline mode uses in-memory storage and a fixed fixture so the complete game can run without credentials or a database. Real image generation is not active in mock mode.
