export class AudiotoolToMidiError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = 'AudiotoolToMidiError';
    this.statusCode = statusCode;
  }
}

export class AudiotoolProjectError extends AudiotoolToMidiError {
  constructor(message: string, statusCode = 400, readonly rpcCode?: string) {
    super(message, statusCode);
    this.name = 'AudiotoolProjectError';
  }
}

export class AudiotoolTermsRequiredError extends AudiotoolProjectError {
  constructor() {
    super(
      'Audiotool has updated its Terms of Use. Open Audiotool with the same account and launch Studio to review them. If you accept, return here and try again.',
      403,
      'failed_precondition'
    );
    this.name = 'AudiotoolTermsRequiredError';
  }
}

export class AudiotoolSdkUnavailableError extends AudiotoolToMidiError {
  constructor(message = '@audiotool/nexus is required for live Audiotool access.') {
    super(message, 500);
    this.name = 'AudiotoolSdkUnavailableError';
  }
}

export class AudiotoolExportNotImplementedError extends AudiotoolToMidiError {
  constructor(message = 'Audiotool project extraction is not implemented yet.') {
    super(message, 501);
    this.name = 'AudiotoolExportNotImplementedError';
  }
}
