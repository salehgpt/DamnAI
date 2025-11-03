# Systems Causal Map

## The ZIP Attachment Data Flow (5-Node Diagram)

```
┌─────────────────────┐
│  1. USER DROPS ZIP  │
│  (Browser Event)    │
└──────────┬──────────┘
           │
           │ FileReader.readAsDataURL()
           ↓
┌─────────────────────┐
│  2. REACT STATE     │
│  attachedFiles[]    │
│  .content = base64  │
└──────────┬──────────┘
           │
           │ Prompt Construction
           ↓
┌─────────────────────┐
│  3. PROMPT BUILDER  │◄─── ❌ OLD: Only included substring(0,50)
│  WarpChat.tsx:320   │     ✅ NEW: Includes full ${base64Data}
└──────────┬──────────┘
           │
           │ Send to LLM
           ↓
┌─────────────────────┐
│  4. AGENT (LLM)     │
│  Receives prompt    │
│  + full base64 data │
└──────────┬──────────┘
           │
           │ Tool Call Decision
           ↓
┌─────────────────────┐
│  5. WRITE_FILE      │
│  path: file.zip     │
│  content: <base64>  │◄─── ✅ Now has actual data to write!
└─────────────────────┘
```

## Causal Relationships

**Cause**: Base64 data truncated at prompt construction (substring)  
**Effect**: Agent cannot use WRITE_FILE (no content parameter)

**Cause**: Agent lacks file content  
**Effect**: Cannot save file to disk

**Cause**: File not on disk  
**Effect**: unzip command fails

## Fix Point
**Node 3 (Prompt Builder)** - Change from preview to full data inclusion
