# Decision Note

**Date**: 2025-11-02  
**Context**: ZIP attachment handling failure

## Goal
Enable agent to save attached ZIP files by providing full base64 data in prompt.

## Decision
Include full `${base64Data}` variable in prompt (not substring preview).

**Rationale**:
1. Agent needs actual content to pass to WRITE_FILE tool
2. Previous fix only updated instructions, not data availability
3. Base64 data already in memory - just need to flow it to prompt
4. No security risk - data already user-provided

## Implementation
```typescript
// Component: WarpChat.tsx
// Lines: 320-345
// Changed from: ${base64Data.substring(0, 50)}...
// Changed to:   Content: ${base64Data}
```

## Success Metrics
- `agent_write_file_calls` > 0 (agent actually uses WRITE_FILE)
- `file_save_success_rate` = 100% (files save correctly)
- `unzip_error_rate` = 0% (no more "cannot find" errors)

## Timeout
- Implementation: 15 minutes
- Verification: 10 minutes
- Total: 25 minutes

## Fallback
If full base64 causes context length issues:
1. Check file size before including
2. If > 10MB, use alternative approach (chunked upload or direct file save)
3. Add warning to UI for large files
