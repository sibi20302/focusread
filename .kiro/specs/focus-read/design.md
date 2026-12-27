# Design Document: FocusRead

## Overview

FocusRead is a client-side React application that implements speed-reading through word-by-word display with an anchored-letter technique. The system processes text input, displays words sequentially at a fixed anchor point with visual highlighting, and provides playback controls for an optimal reading experience.

The application uses a component-based architecture with clear separation between text processing, display rendering, timing control, and session management. All functionality is implemented client-side with no backend dependencies, using browser APIs for file handling and local storage for persistence.

## Architecture

The system follows a modular React architecture with the following key components:

```mermaid
graph TB
    A[App Component] --> B[TextInput Component]
    A --> C[Reader Component]
    A --> D[Controls Component]
    
    C --> E[WordDisplay Component]
    C --> F[ParagraphSynthesis Component]
    
    G[TextProcessor Service] --> H[Zustand Store]
    I[SpeedController Service] --> H
    J[SessionManager Service] --> H
    K[DisplayEngine Service] --> H
    
    B --> G
    D --> I
    C --> K
    J --> L[LocalStorage API]
```

**Core Services:**
- **TextProcessor**: Handles text parsing, preprocessing, and word extraction
- **DisplayEngine**: Manages word rendering with anchor positioning and visual effects
- **SpeedController**: Controls timing intervals and playback state
- **SessionManager**: Handles progress tracking and settings persistence

**State Management:**
- Zustand store for centralized state management
- LocalStorage integration for persistence
- Reactive updates for UI components

## Components and Interfaces

### TextProcessor Service

```typescript
interface TextProcessor {
  processText(input: string): ProcessedText;
  extractWords(text: string): Word[];
  detectParagraphs(text: string): Paragraph[];
}

interface ProcessedText {
  words: Word[];
  paragraphs: Paragraph[];
  totalWords: number;
}

interface Word {
  text: string;
  anchorIndex: number;
  paragraphId: number;
  position: number;
}

interface Paragraph {
  id: number;
  startWordIndex: number;
  endWordIndex: number;
  text: string;
}
```

### DisplayEngine Service

```typescript
interface DisplayEngine {
  renderWord(word: Word, anchorPosition: Position): void;
  calculateAnchorPosition(word: Word): number;
  renderParagraphSynthesis(paragraph: Paragraph): void;
  clearDisplay(): void;
}

interface Position {
  x: number;
  y: number;
}

interface DisplayConfig {
  anchorColor: string; // '#ff0000' (red)
  textColor: string;   // '#ffffff' (white)
  backgroundColor: string; // '#000000' (black)
  fontSize: number;
  fontFamily: string;
}
```

### SpeedController Service

```typescript
interface SpeedController {
  setSpeed(wpm: number): void;
  getInterval(): number;
  play(): void;
  pause(): void;
  isPlaying(): boolean;
}

interface SpeedConfig {
  currentWPM: number;
  minWPM: number; // 150
  maxWPM: number; // 800
  defaultWPM: number; // 300
}
```

### SessionManager Service

```typescript
interface SessionManager {
  saveProgress(position: number): void;
  loadProgress(): number;
  saveSettings(settings: UserSettings): void;
  loadSettings(): UserSettings;
  createSession(text: ProcessedText): ReadingSession;
}

interface ReadingSession {
  id: string;
  currentWordIndex: number;
  totalWords: number;
  startTime: Date;
  pausedTime?: Date;
  completedParagraphs: number[];
}

interface UserSettings {
  preferredWPM: number;
  fontSize: number;
  autoSave: boolean;
}
```

## Data Models

### Core Data Structures

**Word Model:**
```typescript
class Word {
  constructor(
    public text: string,
    public anchorIndex: number,
    public paragraphId: number,
    public position: number
  ) {}
  
  getAnchorLetter(): string {
    return this.text[this.anchorIndex];
  }
  
  getPreAnchor(): string {
    return this.text.substring(0, this.anchorIndex);
  }
  
  getPostAnchor(): string {
    return this.text.substring(this.anchorIndex + 1);
  }
}
```

**Paragraph Model:**
```typescript
class Paragraph {
  constructor(
    public id: number,
    public startWordIndex: number,
    public endWordIndex: number,
    public text: string
  ) {}
  
  getWordCount(): number {
    return this.endWordIndex - this.startWordIndex + 1;
  }
  
  containsWord(wordIndex: number): boolean {
    return wordIndex >= this.startWordIndex && wordIndex <= this.endWordIndex;
  }
}
```

**Application State:**
```typescript
interface AppState {
  // Text and Processing
  originalText: string;
  processedText: ProcessedText | null;
  
  // Reading State
  currentWordIndex: number;
  isPlaying: boolean;
  currentSpeed: number;
  
  // UI State
  showControls: boolean;
  showParagraphSynthesis: boolean;
  currentParagraph: Paragraph | null;
  
  // Session
  currentSession: ReadingSession | null;
  userSettings: UserSettings;
}
```

### Text Processing Pipeline

**Input Processing Flow:**
1. Raw text input (paste/file upload)
2. Normalize whitespace and line breaks
3. Strip punctuation while preserving word boundaries
4. Split into words and detect paragraph boundaries
5. Calculate anchor positions for each word
6. Create Word and Paragraph objects
7. Store in ProcessedText structure

**Anchor Position Calculation:**
```typescript
function calculateAnchorIndex(word: string): number {
  const length = word.length;
  if (length <= 1) return 0;
  if (length <= 3) return 1;
  
  // 30-40% into the word, rounded to nearest integer
  const percentage = 0.35; // 35% as middle of range
  return Math.round(length * percentage);
}
```

### Performance Considerations

**Memory Management:**
- Lazy loading for large documents
- Efficient word array indexing
- Minimal DOM manipulation during rendering
- Reuse of display elements

**Rendering Optimization:**
- requestAnimationFrame for smooth animations
- CSS transforms for positioning
- Minimal reflows and repaints
- Debounced speed adjustments

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Text Processing Consistency
*For any* valid text input (pasted text, .txt file, or .md file), the Text_Processor should successfully parse and process the content, producing a valid ProcessedText object with normalized whitespace, stripped punctuation, and preserved paragraph structure.
**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6**

### Property 2: Anchor Position Calculation
*For any* word with length greater than 1, the calculated anchor index should be between 30-40% of the word length (rounded to nearest integer) and within valid string bounds.
**Validates: Requirements 2.2**

### Property 3: Fixed Anchor Positioning
*For any* sequence of words with different lengths, the anchor letter should always appear at the same fixed screen coordinates regardless of word length variations.
**Validates: Requirements 2.1, 2.6**

### Property 4: Display Color Scheme
*For any* word being displayed, the anchor letter should be red, non-anchor letters should be white, and the background should be black, maintaining high contrast throughout.
**Validates: Requirements 2.3, 2.4, 2.5, 8.2**

### Property 5: Speed Control Validation
*For any* WPM value between 150-800, the Speed_Controller should accept the value and calculate correct timing intervals, while rejecting values outside this range.
**Validates: Requirements 3.2, 3.3**

### Property 6: Speed Change Responsiveness
*For any* speed adjustment during active reading, the new timing should be applied to the next word display without delay or interruption.
**Validates: Requirements 3.5, 5.6**

### Property 7: Paragraph Synthesis Behavior
*For any* paragraph boundary in the text, the system should pause automatic progression and display the complete paragraph text for synthesis.
**Validates: Requirements 4.1, 4.2, 4.4**

### Property 8: Navigation Accuracy
*For any* current word position, using rewind (left arrow) should move back exactly 5 words, and skip (right arrow) should move forward exactly 5 words, with proper boundary handling.
**Validates: Requirements 5.2, 5.3**

### Property 9: Playback Control Consistency
*For any* playback state (playing or paused), the spacebar, play button, and pause button should correctly toggle or set the playback state with immediate effect.
**Validates: Requirements 5.1, 5.4, 5.5**

### Property 10: Session Persistence Round-trip
*For any* user settings (speed, position), saving to local storage and then loading should restore the exact same values, demonstrating reliable persistence.
**Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5**

### Property 11: Animation Framework Usage
*For any* word display animation, the system should use requestAnimationFrame for timing rather than setTimeout or setInterval.
**Validates: Requirements 7.5**

## Error Handling

### Input Validation
- **File Upload Errors**: Handle unsupported file types, corrupted files, and files exceeding size limits
- **Text Processing Errors**: Manage empty input, extremely long documents, and malformed text
- **Speed Validation**: Reject invalid WPM values and provide user feedback

### Runtime Error Recovery
- **Display Errors**: Gracefully handle rendering failures and font loading issues
- **Storage Errors**: Handle local storage quota exceeded and access denied scenarios
- **Navigation Errors**: Prevent navigation beyond document boundaries

### User Experience Errors
- **Session Recovery**: Restore reading state after browser crashes or unexpected closures
- **Performance Degradation**: Automatically adjust settings if performance drops below acceptable levels
- **Accessibility**: Provide fallbacks for users with disabilities or limited browser capabilities

### Error Reporting Strategy
```typescript
interface ErrorHandler {
  logError(error: Error, context: string): void;
  showUserMessage(message: string, severity: 'info' | 'warning' | 'error'): void;
  recoverFromError(error: Error): boolean;
}
```

## Testing Strategy

### Dual Testing Approach

The testing strategy employs both unit tests and property-based tests to ensure comprehensive coverage:

**Unit Tests** focus on:
- Specific examples and edge cases (empty text, single-word documents, boundary conditions)
- Integration points between components (TextProcessor → DisplayEngine data flow)
- Error conditions and recovery scenarios
- User interface interactions and state transitions

**Property-Based Tests** focus on:
- Universal properties that hold for all inputs (anchor positioning, text processing consistency)
- Comprehensive input coverage through randomization (various text lengths, speeds, file types)
- Mathematical relationships and invariants (timing calculations, position tracking)

### Property-Based Testing Configuration

**Framework**: Use `fast-check` for TypeScript property-based testing
**Test Configuration**: Minimum 100 iterations per property test to ensure thorough coverage
**Test Tagging**: Each property test references its design document property using the format:
- **Feature: focus-read, Property 1: Text Processing Consistency**
- **Feature: focus-read, Property 2: Anchor Position Calculation**
- etc.

### Testing Implementation Guidelines

**Unit Testing Balance**:
- Avoid excessive unit tests for scenarios covered by property tests
- Focus unit tests on specific integration scenarios and user workflows
- Test error conditions that are difficult to generate randomly
- Verify UI component rendering and interaction behaviors

**Property Test Coverage**:
- Each correctness property must be implemented as a single property-based test
- Generate diverse test inputs (various text lengths, speeds, file contents)
- Verify mathematical relationships and consistency requirements
- Test system behavior across the full range of valid inputs

### Performance Testing Considerations

While automated performance testing is challenging, the following approaches ensure acceptable performance:
- **Benchmark Tests**: Measure text processing time for documents of various sizes
- **Memory Profiling**: Monitor memory usage during large document processing
- **Rendering Performance**: Verify smooth animation at maximum supported speeds
- **Load Testing**: Test with documents approaching the 50,000-word limit