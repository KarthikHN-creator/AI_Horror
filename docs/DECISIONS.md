# Decisions

- Offline mode uses in-memory case storage and a deterministic fixture, avoiding a MongoDB requirement for local UI and API development. When `MONGODB_URI` is set, the configured Mongoose connection is started; persistence integration remains a follow-up.
- Audio ambience is generated with the Web Audio API to avoid shipping uncredited audio assets. Playback is opt-in.
- Case images in the fixture use CSS-rendered evidence cards rather than generated or stored image files, keeping mock mode self-contained.
