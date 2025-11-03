# Failure Map

## Critical Component: Prompt Construction (WarpChat.tsx:320)

### Failure Scenario 1: File too large for context
**Trigger**: base64Data.length > 1,000,000 chars (≈750KB decoded)  
**Symptom**: LLM context overflow or truncation  
**Fallback**:
1. Check file size before including: `if (base64Data.length > 1_000_000)`
2. Alternative: Show warning message instead of including data
3. Notify user: "File too large - please use smaller ZIP or extract first"
4. Provide manual upload option

**Steps**:
```typescript
const MAX_BASE64_SIZE = 1_000_000; // ~750KB decoded
if (base64Data.length > MAX_BASE64_SIZE) {
  return `[ZIP Archive: "${file.name}" (${Math.round(base64Data.length * 0.75 / 1024)}KB)]
  
  ⚠️  File too large to include in prompt.
  
  Options:
  1. Extract files first, then attach individual files
  2. Upload to file storage and provide path
  3. Use smaller ZIP file`;
}
```

### Failure Scenario 2: Agent ignores WRITE_FILE instruction
**Trigger**: LLM doesn't recognize format or skips step  
**Symptom**: Agent still tries to unzip non-existent file  
**Fallback**:
1. Add explicit YAML-like format to force parsing
2. Use numbered steps with clear delimiters
3. Add "ACTION REQUIRED" header
4. If still fails, intervene with system message

**Escalation**: Log event to `metrics/agent_failures.json` for pattern detection

### Failure Scenario 3: Base64 data corrupted during transmission
**Trigger**: Prompt escaping or encoding issues  
**Symptom**: WRITE_FILE succeeds but file is corrupted (unzip fails)  
**Fallback**:
1. Verify base64 length matches original
2. Add checksum to prompt (SHA256 hash)
3. Agent verifies file size after write
4. Re-try with sanitized base64 (remove whitespace)

**Steps**:
```typescript
const sha256Hash = await crypto.subtle.digest('SHA-256', 
  new TextEncoder().encode(base64Data));
// Include in prompt: "Expected SHA256: ${hashHex}"
```

### Failure Scenario 4: WRITE_FILE tool execution fails
**Trigger**: File system permissions, disk space, invalid path  
**Symptom**: Tool returns error  
**Fallback**:
1. Agent should catch error and try alternative path
2. Check disk space first: `RUN_COMMAND: "df -h ."`
3. Try temp directory: `/tmp/${file.name}`
4. Escalate to user with clear error message

## Escalation Path

**Level 1** (Automatic Retry):
- Detect failure in tool response
- Agent retries with fallback path
- Log to `solver/LEARN.log`

**Level 2** (User Notification):
- Show clear error message in UI
- Provide actionable suggestions
- Offer manual file save option

**Level 3** (Developer Intervention):
- Pattern of failures (> 3 in 10 minutes)
- Log to monitoring system
- Create GitHub issue with context
- Attach snapshot: `solver/snapshot_${timestamp}.json`

## Snapshot Artifacts for Failure Analysis

When failure detected, capture:
```json
{
  "timestamp": "2025-11-02T...",
  "file_name": "orionx-deep-kit.zip",
  "base64_length": 12847,
  "decoded_size_kb": 9.6,
  "prompt_included": true,
  "agent_response": "...",
  "tool_calls": [...],
  "error": "...",
  "working_directory": "/Users/...",
  "disk_space_mb": 45320
}
```
