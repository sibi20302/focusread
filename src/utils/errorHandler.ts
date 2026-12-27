/**
 * Error handling utilities for FocusRead application
 * Provides centralized error management, user-friendly messages, and recovery strategies
 */

export interface ErrorInfo {
  code: string;
  message: string;
  userMessage: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  recoverable: boolean;
  context?: Record<string, unknown>;
}

export class FocusReadError extends Error {
  public readonly code: string;
  public readonly userMessage: string;
  public readonly severity: 'low' | 'medium' | 'high' | 'critical';
  public readonly recoverable: boolean;
  public readonly context?: Record<string, unknown>;

  constructor(info: ErrorInfo) {
    super(info.message);
    this.name = 'FocusReadError';
    this.code = info.code;
    this.userMessage = info.userMessage;
    this.severity = info.severity;
    this.recoverable = info.recoverable;
    this.context = info.context;
  }
}

export class ErrorHandler {
  private static instance: ErrorHandler;
  private errorCallbacks: ((error: FocusReadError) => void)[] = [];

  private constructor() {}

  static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }

  /**
   * Handle an error with appropriate logging and user notification
   */
  handleError(error: Error | FocusReadError, context?: Record<string, unknown>): FocusReadError {
    let focusReadError: FocusReadError;

    if (error instanceof FocusReadError) {
      focusReadError = error;
    } else {
      // Convert generic error to FocusReadError
      focusReadError = this.convertToFocusReadError(error, context);
    }

    // Log error for debugging
    this.logError(focusReadError);

    // Notify error callbacks
    this.errorCallbacks.forEach(callback => {
      try {
        callback(focusReadError);
      } catch (callbackError) {
        console.error('Error in error callback:', callbackError);
      }
    });

    return focusReadError;
  }

  /**
   * Register a callback to be called when errors occur
   */
  onError(callback: (error: FocusReadError) => void): void {
    this.errorCallbacks.push(callback);
  }

  /**
   * Remove an error callback
   */
  removeErrorCallback(callback: (error: FocusReadError) => void): void {
    const index = this.errorCallbacks.indexOf(callback);
    if (index > -1) {
      this.errorCallbacks.splice(index, 1);
    }
  }

  /**
   * Create specific error types for common scenarios
   */
  static createTextProcessingError(originalError: Error, context?: Record<string, unknown>): FocusReadError {
    return new FocusReadError({
      code: 'TEXT_PROCESSING_ERROR',
      message: `Text processing failed: ${originalError.message}`,
      userMessage: 'Failed to process the text. Please check your input and try again.',
      severity: 'medium',
      recoverable: true,
      context: { originalError: originalError.message, ...context }
    });
  }

  static createFileUploadError(originalError: Error, fileName?: string): FocusReadError {
    return new FocusReadError({
      code: 'FILE_UPLOAD_ERROR',
      message: `File upload failed: ${originalError.message}`,
      userMessage: `Failed to upload file${fileName ? ` "${fileName}"` : ''}. Please check the file format and try again.`,
      severity: 'medium',
      recoverable: true,
      context: { originalError: originalError.message, fileName }
    });
  }

  static createSpeedValidationError(wpm: number): FocusReadError {
    return new FocusReadError({
      code: 'SPEED_VALIDATION_ERROR',
      message: `Invalid WPM value: ${wpm}. Must be between 150-800.`,
      userMessage: 'Reading speed must be between 150 and 800 words per minute.',
      severity: 'low',
      recoverable: true,
      context: { invalidWPM: wpm }
    });
  }

  static createStorageError(operation: string, originalError: Error): FocusReadError {
    return new FocusReadError({
      code: 'STORAGE_ERROR',
      message: `Storage operation failed: ${operation} - ${originalError.message}`,
      userMessage: 'Failed to save your settings. Your preferences may not be preserved.',
      severity: 'low',
      recoverable: true,
      context: { operation, originalError: originalError.message }
    });
  }

  static createDisplayError(originalError: Error): FocusReadError {
    return new FocusReadError({
      code: 'DISPLAY_ERROR',
      message: `Display rendering failed: ${originalError.message}`,
      userMessage: 'Display error occurred. Please refresh the page and try again.',
      severity: 'high',
      recoverable: false,
      context: { originalError: originalError.message }
    });
  }

  static createNavigationError(wordIndex: number, totalWords: number): FocusReadError {
    return new FocusReadError({
      code: 'NAVIGATION_ERROR',
      message: `Invalid navigation: word index ${wordIndex} out of bounds (0-${totalWords - 1})`,
      userMessage: 'Navigation error occurred. Unable to move to the requested position.',
      severity: 'medium',
      recoverable: true,
      context: { wordIndex, totalWords }
    });
  }

  static createPerformanceError(operation: string, duration: number): FocusReadError {
    return new FocusReadError({
      code: 'PERFORMANCE_ERROR',
      message: `Performance degradation detected: ${operation} took ${duration}ms`,
      userMessage: 'Performance issue detected. Consider reducing reading speed or using a smaller document.',
      severity: 'medium',
      recoverable: true,
      context: { operation, duration }
    });
  }

  /**
   * Convert a generic error to a FocusReadError
   */
  private convertToFocusReadError(error: Error, context?: Record<string, unknown>): FocusReadError {
    // Try to categorize the error based on its message or type
    const message = error.message.toLowerCase();

    if (message.includes('file') || message.includes('upload')) {
      return ErrorHandler.createFileUploadError(error);
    }

    if (message.includes('storage') || message.includes('localstorage')) {
      return ErrorHandler.createStorageError('unknown', error);
    }

    if (message.includes('display') || message.includes('render')) {
      return ErrorHandler.createDisplayError(error);
    }

    // Generic error
    return new FocusReadError({
      code: 'GENERIC_ERROR',
      message: error.message,
      userMessage: 'An unexpected error occurred. Please try again.',
      severity: 'medium',
      recoverable: true,
      context: { originalError: error.message, ...context }
    });
  }

  /**
   * Log error with appropriate level based on severity
   */
  private logError(error: FocusReadError): void {
    const logMessage = `[${error.code}] ${error.message}`;
    const logContext = error.context ? JSON.stringify(error.context) : '';

    switch (error.severity) {
      case 'critical':
        console.error(`🚨 CRITICAL: ${logMessage}`, logContext);
        break;
      case 'high':
        console.error(`❌ HIGH: ${logMessage}`, logContext);
        break;
      case 'medium':
        console.warn(`⚠️ MEDIUM: ${logMessage}`, logContext);
        break;
      case 'low':
        console.info(`ℹ️ LOW: ${logMessage}`, logContext);
        break;
    }
  }
}

/**
 * Utility function to safely execute async operations with error handling
 */
export async function safeAsync<T>(
  operation: () => Promise<T>,
  errorFactory: (error: Error) => FocusReadError
): Promise<{ success: true; data: T } | { success: false; error: FocusReadError }> {
  try {
    const data = await operation();
    return { success: true, data };
  } catch (error) {
    const focusReadError = errorFactory(error instanceof Error ? error : new Error(String(error)));
    ErrorHandler.getInstance().handleError(focusReadError);
    return { success: false, error: focusReadError };
  }
}

/**
 * Utility function to safely execute sync operations with error handling
 */
export function safeSync<T>(
  operation: () => T,
  errorFactory: (error: Error) => FocusReadError
): { success: true; data: T } | { success: false; error: FocusReadError } {
  try {
    const data = operation();
    return { success: true, data };
  } catch (error) {
    const focusReadError = errorFactory(error instanceof Error ? error : new Error(String(error)));
    ErrorHandler.getInstance().handleError(focusReadError);
    return { success: false, error: focusReadError };
  }
}

/**
 * Performance monitoring utility
 */
export class PerformanceMonitor {
  private static measurements: Map<string, number> = new Map();

  static startMeasurement(operation: string): void {
    this.measurements.set(operation, performance.now());
  }

  static endMeasurement(operation: string, warningThreshold: number = 100): void {
    const startTime = this.measurements.get(operation);
    if (startTime === undefined) {
      console.warn(`No start measurement found for operation: ${operation}`);
      return;
    }

    const duration = performance.now() - startTime;
    this.measurements.delete(operation);

    if (duration > warningThreshold) {
      const error = ErrorHandler.createPerformanceError(operation, duration);
      ErrorHandler.getInstance().handleError(error);
    }
  }
}