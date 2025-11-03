# TASK-T1.md

**Task ID**: T1  
**Created**: 2025-11-02  
**Time Budget**: 15 minutes  
**Mode**: Systems → Convergent

## Goal
Include full base64 data in agent prompt so WRITE_FILE tool has actual content to save.

## Micro-Steps

1. ✅ Identify truncation point (line 338: `substring(0, 50)`)
2. ✅ Replace preview with full data: `Content: ${base64Data}`
3. ✅ Format prompt with clear visual separator
4. ✅ Include file size calculation for transparency
5. [ ] Test with actual ZIP file upload
6. [ ] Verify agent calls WRITE_FILE with full content

## Success Criteria

- [ ] Full `${base64Data}` variable included in prompt (no substring)
- [ ] Agent receives complete base64 string
- [ ] Agent successfully calls `WRITE_FILE(path: "file.zip", content: <full_base64>)`
- [ ] File is saved to disk
- [ ] Agent can then unzip and analyze

## Verifier Command
```bash
# Manual test:
# 1. Attach test.zip file
# 2. Send message "analyse"
# 3. Check agent response includes WRITE_FILE with full base64
# 4. Verify file appears on disk with correct size
```

## Completion Time
- Started: 2025-11-02 (current)
- Estimated: 15 min
- Actual: TBD
