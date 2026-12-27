# FocusRead - Speed Reading Application

A React-based speed reading application that presents text one word at a time using an anchored-letter display technique to eliminate eye movement and increase reading speed while maintaining comprehension.

## Features

- **Anchored-Letter Display**: Words are displayed with a fixed anchor point (30-40% into the word) highlighted in red
- **Configurable Speed**: Reading speeds from 150-800 WPM with precise timing control
- **Multiple Input Methods**: Support for pasted text, .txt files, and .md files
- **Paragraph Synthesis**: Automatic pauses at paragraph boundaries for comprehension
- **Keyboard Controls**: Spacebar for play/pause, arrow keys for navigation
- **Session Persistence**: Save reading progress and preferences to local storage
- **High Contrast Design**: Black background with white text for optimal readability

## Technology Stack

- **React 18** with TypeScript for the UI framework
- **Vite** for fast development and building
- **Tailwind CSS** for styling with custom focus-reading color scheme
- **Zustand** for lightweight state management
- **Vitest** for unit testing
- **fast-check** for property-based testing

## Getting Started

### Prerequisites

- Node.js (version 18 or higher)
- npm or yarn package manager

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

### Development

Start the development server:
```bash
npm run dev
```

Run tests:
```bash
npm run test
```

Run tests with UI:
```bash
npm run test:ui
```

Build for production:
```bash
npm run build
```

## Project Structure

```
src/
├── components/          # React components
│   ├── TextInput.tsx   # Text input and file upload
│   ├── WordDisplay.tsx # Main word display area
│   └── Controls.tsx    # Playback controls
├── services/           # Core business logic
│   ├── TextProcessor.ts    # Text parsing and preprocessing
│   ├── DisplayEngine.ts   # Word rendering and positioning
│   ├── SpeedController.ts  # Timing and playback control
│   └── SessionManager.ts  # Progress and settings persistence
├── store/              # Zustand state management
├── types/              # TypeScript type definitions
└── test/               # Test utilities and setup
```

## Usage

1. **Input Text**: Paste text directly or upload a .txt/.md file
2. **Adjust Speed**: Use the speed slider to set your preferred WPM (150-800)
3. **Start Reading**: Press spacebar or click play to begin
4. **Navigate**: Use left/right arrow keys to skip backward/forward by 5 words
5. **Synthesis Stops**: The app automatically pauses at paragraph boundaries for comprehension

## Keyboard Shortcuts

- **Spacebar**: Play/Pause toggle
- **Left Arrow**: Rewind 5 words
- **Right Arrow**: Skip forward 5 words

## Development Status

This project is currently under development. The following tasks are planned:

- [x] Project Setup and Core Infrastructure
- [ ] Text Processing Service Implementation
- [ ] Word and Anchor Position Logic
- [ ] Display Engine and Visual Rendering
- [ ] Speed 