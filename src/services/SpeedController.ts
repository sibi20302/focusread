// SpeedController service - manages reading speed, timing intervals, and playback state
import { SpeedConfig } from '../types';

export class SpeedController {
  private config: SpeedConfig;
  private playing: boolean = false;
  private onSpeedChangeCallback?: (wpm: number) => void;
  private onPlayStateChangeCallback?: (isPlaying: boolean) => void;

  constructor() {
    this.config = {
      currentWPM: 300,
      minWPM: 150,
      maxWPM: 800,
      defaultWPM: 300,
    };
  }

  /**
   * Sets the reading speed in words per minute
   * @param wpm - Words per minute (must be between 150-800)
   * @throws Error if WPM is outside valid range
   */
  setSpeed(wpm: number): void {
    if (!this.isValidWPM(wpm)) {
      throw new Error(`Invalid WPM: ${wpm}. Must be between ${this.config.minWPM} and ${this.config.maxWPM}`);
    }
    
    const previousWPM = this.config.currentWPM;
    this.config.currentWPM = wpm;
    
    // Notify callback if speed changed
    if (previousWPM !== wpm && this.onSpeedChangeCallback) {
      this.onSpeedChangeCallback(wpm);
    }
  }

  /**
   * Gets the current reading speed
   */
  getCurrentSpeed(): number {
    return this.config.currentWPM;
  }

  /**
   * Calculates the timing interval in milliseconds for the current WPM
   * Formula: (60 seconds * 1000 ms) / WPM = ms per word
   */
  getInterval(): number {
    return Math.round(60000 / this.config.currentWPM);
  }

  /**
   * Starts playback
   */
  play(): void {
    if (!this.playing) {
      this.playing = true;
      if (this.onPlayStateChangeCallback) {
        this.onPlayStateChangeCallback(true);
      }
    }
  }

  /**
   * Pauses playback
   */
  pause(): void {
    if (this.playing) {
      this.playing = false;
      if (this.onPlayStateChangeCallback) {
        this.onPlayStateChangeCallback(false);
      }
    }
  }

  /**
   * Toggles between play and pause states
   */
  toggle(): void {
    if (this.playing) {
      this.pause();
    } else {
      this.play();
    }
  }

  /**
   * Returns current playback state
   */
  isPlaying(): boolean {
    return this.playing;
  }

  /**
   * Validates if a WPM value is within acceptable range
   */
  private isValidWPM(wpm: number): boolean {
    return Number.isInteger(wpm) && wpm >= this.config.minWPM && wpm <= this.config.maxWPM;
  }

  /**
   * Gets the speed configuration
   */
  getConfig(): SpeedConfig {
    return { ...this.config };
  }

  /**
   * Resets speed to default value
   */
  resetToDefault(): void {
    this.setSpeed(this.config.defaultWPM);
  }

  /**
   * Sets callback for speed changes (for immediate responsiveness)
   */
  onSpeedChange(callback: (wpm: number) => void): void {
    this.onSpeedChangeCallback = callback;
  }

  /**
   * Sets callback for play state changes
   */
  onPlayStateChange(callback: (isPlaying: boolean) => void): void {
    this.onPlayStateChangeCallback = callback;
  }

  /**
   * Gets the minimum allowed WPM
   */
  getMinWPM(): number {
    return this.config.minWPM;
  }

  /**
   * Gets the maximum allowed WPM
   */
  getMaxWPM(): number {
    return this.config.maxWPM;
  }

  /**
   * Gets the default WPM
   */
  getDefaultWPM(): number {
    return this.config.defaultWPM;
  }
}