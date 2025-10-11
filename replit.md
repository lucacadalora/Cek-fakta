# VeriCheck Indonesia - AI-Orchestrated Fact-Checking Platform

## Project Overview
VeriCheck Indonesia is a comprehensive AI-orchestrated fact-checking platform specifically designed for Indonesia to combat hoaxes and disinformation. The platform leverages multi-AI orchestration (Grok + Perplexity + GPT-4.1 OCR) with a unique historical claim intelligence system that prevents redundant searches by matching similar claims using semantic similarity.

### Key Features
- **Multi-AI Orchestration**: Grok-4-Fast for claim decomposition → Perplexity for evidence discovery → GPT-4.1 for OCR
- **Historical Intelligence**: Semantic similarity matching (cosine > 0.85) prevents redundant searches
- **Bilingual Support**: Full Bahasa Indonesia and English support
- **Trust-First Design**: Material Design 3 with governmental blue scheme (#1E5BDD)
- **Transparent Scoring**: Fact Integrity Score (0-100) with 5-tier labeling system
- **Evidence Archiving**: Wayback Machine integration for permanent evidence preservation
- **No Social Media Policy**: Strict blocking of Twitter/X, Facebook, TikTok, Instagram citations

## Current Status (October 11, 2025)
✅ **Completed**:
- Full development environment setup with PostgreSQL database
- Comprehensive database schema with UUID-based relationships
- Complete frontend architecture with 10+ React components
- Beautiful Material Design 3 UI implementation
- Bilingual i18n system (ID/EN)
- All AI integrations configured (OpenAI, Perplexity, xAI)
- Routing structure (Home, History, Analytics pages)
- Trust-first color palette and typography system

🚀 **Application is running** on port 5000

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
1. **Grok-4-Fast**: Claim decomposition and fact-checking plan generation
2. **Perplexity**: Ranked evidence discovery with source quality assessment
3. **GPT-4.1**: OCR for image-based claims and synthesis
4. **Evidence Ranking**: BM25 + vector similarity for relevance
5. **NLI Stance Detection**: Entailment/contradiction analysis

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

## Recent Changes (October 11, 2025)
- Created complete frontend component architecture
- Implemented all React components with Material Design 3
- Set up routing and page structure
- Configured bilingual i18n system
- Added analytics dashboard with real-time charts
- Implemented processing status animations
- Created verdict display with FIS visualization
- Built evidence cards with source tier badges

## Next Steps
1. Implement backend API routes for claim processing
2. Connect AI orchestration system
3. Set up semantic similarity matching for historical claims
4. Implement Wayback Machine archiving
5. Add real-time processing pipeline
6. Complete database operations
7. Add authentication system
8. Implement rate limiting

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
- `OPENAI_API_KEY`: OpenAI API key (configured via Replit AI Integration)
- `PERPLEXITY_API_KEY`: Perplexity API key (configured)
- `XAI_API_KEY`: xAI/Grok API key (configured)
- `SESSION_SECRET`: Session secret for authentication (configured)

## API Endpoints (To Be Implemented)
- `POST /api/ingest`: Submit claim for fact-checking
- `GET /api/claims/:id/status`: Get processing status
- `GET /api/claims/:id/result`: Get fact-check result
- `GET /api/claims/history`: Get user's fact-check history
- `GET /api/analytics`: Get analytics data
- `POST /api/claims/:id/archive`: Archive evidence to Wayback Machine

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