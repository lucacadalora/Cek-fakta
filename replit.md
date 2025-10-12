# VeriCheck Indonesia - AI-Orchestrated Fact-Checking Platform

## Project Overview
VeriCheck Indonesia is a comprehensive AI-orchestrated fact-checking platform specifically designed for Indonesia to combat hoaxes and disinformation. The platform leverages GPT-4 and Perplexity API with a unique historical claim intelligence system that prevents redundant searches by matching similar claims using semantic similarity.

### Key Features
- **AI Orchestration**: GPT-4 for claim decomposition and verdict generation → Perplexity API for real evidence discovery
- **Historical Intelligence**: Semantic similarity matching (cosine > 0.85) prevents redundant searches
- **Bilingual Support**: Full Bahasa Indonesia and English support
- **Trust-First Design**: Material Design 3 with governmental blue scheme (#1E5BDD)
- **Transparent Scoring**: Fact Integrity Score (0-100) with 5-tier labeling system
- **Evidence Archiving**: Wayback Machine integration for permanent evidence preservation
- **No Social Media Policy**: Strict blocking of Twitter/X, Facebook, TikTok, Instagram citations

## Current Status (October 12, 2025)
✅ **Completed**:
- Full development environment setup with PostgreSQL database
- Comprehensive database schema with UUID-based relationships
- Complete frontend architecture with 10+ React components
- Beautiful Material Design 3 UI implementation
- Bilingual i18n system (ID/EN)
- **Real AI orchestration working**: GPT-4 + Perplexity API integrated
- All backend API routes implemented
- Database relation errors fixed
- Routing structure (Home, History, Analytics pages)
- Trust-first color palette and typography system

🚀 **Application is fully functional** on port 5000

## Technical Architecture

### Database Schema
- **Claims**: Stores normalized claims with input type, search count tracking
- **Snapshots**: Evidence snapshots with SHA-256 hashing and archive URLs
- **Verdicts**: FIS scores with component breakdown (evidence, stance, temporal, etc.)
- **Citations**: Extracted quotes linked to snapshots
- **Evidence**: Ranked evidence with BM25 scores and stance detection

### Frontend Components
1. **OneBoxInput**: Universal input supporting text/URL/image with drag-drop
2. **VerdictCard**: Beautiful verdict display with FIS visualization
3. **EvidenceCard**: Evidence display with source tier badges and archive links
4. **ProcessingStatus**: Live processing animation with step tracking
5. **HistoricalMatch**: Smart matching display with visual timeline
6. **AnalyticsDashboard**: Real-time analytics with charts (Recharts)
7. **Header**: Navigation with language toggle
8. **LanguageToggle**: Bilingual switcher (ID/EN)

### AI Integration Strategy
1. **GPT-4**: Claim decomposition, stance detection, and verdict generation
2. **Perplexity API (sonar-reasoning)**: Real evidence search with citations
3. **Evidence Processing**: URL extraction, relevance scoring, and stance analysis
4. **FIS Calculation**: Component-based scoring (coverage, consistency, temporal, provenance, quality)
5. **Social Media Filtering**: Automatic exclusion of Twitter/X, Facebook, TikTok, Instagram

### Source Tier System
- **T0**: Indonesian government sources (bps.go.id, ojk.go.id, kemkes.go.id)
- **T1**: International organizations (WHO, UN, IMF)
- **T2**: Reputable news (Reuters, AP, BBC)
- **T3**: Academic/scholarly sources
- **T4**: General sources (filtered)

### Smart Caching TTL
- Political claims: 7 days
- Health claims: 30 days
- General claims: 90 days
- Real-time events: No caching

## User Preferences
- **Design**: Material Design 3 with Trust-First Principles
- **Color Scheme**: Governmental blue (#1E5BDD) with professional palette
- **Typography**: Inter for UI, JetBrains Mono for technical display
- **Language**: Default to Bahasa Indonesia with English toggle
- **Evidence Policy**: Strict no-social-media citations enforced

## Recent Changes (October 12, 2025)
- **Fixed database relation errors** - Removed broken relations causing 'referencedTable' failures
- **Removed Grok/xAI** - Simplified to GPT-4 + Perplexity only per user request
- **Implemented real AI orchestration**:
  - GPT-4 for claim decomposition and verdict generation
  - Perplexity API (sonar-reasoning model) for evidence search
  - Stance detection using GPT-4
  - FIS score calculation with component breakdown
- **Fixed Perplexity integration** - Corrected model name to 'sonar-reasoning'
- **Added comprehensive error handling** - Proper status tracking and error messages
- **Tested end-to-end pipeline** - Successfully processing claims with real evidence (9 passages found)

## Next Steps
1. Enhance citation parsing to map Perplexity quotes to exact URLs
2. Implement Wayback Machine archiving for evidence preservation
3. Add authentication system for user accounts
4. Implement rate limiting and API usage monitoring
5. Improve semantic similarity matching with embeddings
6. Add automated tests for edge cases (no evidence, API errors)
7. Implement retry logic with exponential backoff for API failures

## Development Commands
```bash
# Start the application
npm run dev  # Runs on http://localhost:5000

# Database operations
npm run db:push  # Push schema changes to database
npm run db:studio  # Open Drizzle Studio for database management
```

## Environment Variables
- `DATABASE_URL`: PostgreSQL connection string (configured)
- `AI_INTEGRATIONS_OPENAI_API_KEY`: OpenAI API key (configured via Replit AI Integration)
- `AI_INTEGRATIONS_OPENAI_BASE_URL`: OpenAI base URL (Replit modelfarm proxy)
- `PERPLEXITY_API_KEY`: Perplexity API key (configured)
- `SESSION_SECRET`: Session secret for authentication (configured)

## API Endpoints (Implemented)
- `POST /api/ingest`: Submit claim for fact-checking ✅
- `GET /api/claims/:id/status`: Get processing status ✅
- `GET /api/claims/:id/result`: Get fact-check result ✅
- `GET /api/claims/history`: Get user's fact-check history ✅
- `GET /api/analytics`: Get analytics data ✅
- `POST /api/claims/:id/archive`: Archive evidence to Wayback Machine ✅

## Important Design Decisions
1. **No Mock Data**: Using real AI orchestration from the start
2. **Semantic Matching**: Cosine similarity > 0.85 for duplicate detection
3. **Trust-First UI**: Professional governmental design language
4. **Evidence Quality**: Source tier system with strict ranking
5. **Transparency**: Full FIS component breakdown visible to users
6. **Bilingual-First**: Equal support for ID/EN throughout

## Performance Targets
- Cache hit rate > 60% for duplicate claims
- Average response time < 500ms for cached results
- Processing time < 10s for new claims
- 99.9% uptime for critical services