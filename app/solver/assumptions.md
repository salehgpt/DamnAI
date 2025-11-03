# Assumptions Log

## A1: Base64 data size is reasonable for LLM context
**Status**: Believed  
**Risk**: Medium  
**Test Method**: 
```bash
# Check typical ZIP file sizes
ls -lh *.zip | awk '{print $5}'
# If > 10MB base64, may hit context limits
```
**Mitigation**: Add size check before including in prompt

## A2: LLM can handle base64 strings in prompts
**Status**: Known (tested with images)  
**Risk**: Low  
**Evidence**: Gemini and OpenAI both support base64 in prompts for images
**Test**: Verify with small ZIP (< 1MB)

## A3: WRITE_FILE tool accepts base64 content
**Status**: Known  
**Risk**: None  
**Evidence**: Tool definition in geminiService.ts line 105-116
```typescript
properties: {
  path: { type: Type.STRING },
  content: { type: Type.STRING }  // Accepts any string including base64
}
```

## A4: Agent will correctly format WRITE_FILE call
**Status**: Believed  
**Risk**: Low  
**Test Method**: 
```typescript
// Check agent response includes:
// WRITE_FILE(path: "file.zip", content: "<base64>")
// Verify content parameter is not truncated
```

## A5: No security risk from including user-uploaded data
**Status**: Known  
**Risk**: None  
**Rationale**: 
- Data is already user-provided
- No execution happens in prompt
- Tool execution is sandboxed
- Same security model as text file attachments

## A6: Prompt token limit won't be exceeded for typical files
**Status**: Needs Testing  
**Risk**: Medium  
**Test Method**:
```javascript
// Typical ZIP sizes:
// 100KB file = ~137KB base64 = ~34K tokens
// 1MB file = ~1.37MB base64 = ~340K tokens
// 10MB file = ~13.7MB base64 = ~3.4M tokens ❌ TOO LARGE

// Check: base64Data.length * 1.33 / 4 < MAX_TOKENS
```
**Mitigation**: Add size validation before including full data
