// Mini game contract (docs/CONTENT_GUIDE.md). Owned by WP1, implemented by WP5.
// A mini game never changes simulation resources; it only reports a result.

export interface MiniGameResult {
  won: boolean;
  score: number;
}

export interface MiniGameProps {
  onFinish: (r: MiniGameResult) => void;
  onSkip: () => void;
  reducedMotion: boolean;
}
