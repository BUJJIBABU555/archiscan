# 🏛️ ArchiScan

Visual GitHub codebase architecture mapper. Understand any repository in 10 seconds.

![ArchiScan Logo](./public/logo.svg)

## ✨ Features

- 🚀 **Instant Analysis** - Get architecture maps in under 10 seconds
- 🎯 **Smart Entry Points** - AI identifies where to start reading
- 🔮 **Visual Exploration** - Interactive D3.js force-directed graph
- 🤖 **AI-Powered** - Gemini API generates intelligent summaries
- 🎨 **Dark Modern UI** - Beautiful, fast, responsive design
- 🔗 **GitHub Integration** - Works with any public repository

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Visualization**: D3.js
- **AI**: Google Gemini API
- **Deployment**: Vercel

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Gemini API key (get from [Google AI Studio](https://aistudio.google.com/app/apikey))

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   # Copy the example file
   cp .env.example .env.local
   
   # Edit .env.local and add your Gemini API key
   GEMINI_API_KEY=your_api_key_here
   ```

3. **Run development server:**
   ```bash
   npm run dev
   ```
   
   Or with Vercel CLI:
   ```bash
   vercel dev
   ```

4. **Open** [http://localhost:3000](http://localhost:3000)

## 📦 Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import to [Vercel](https://vercel.com)
3. Add `GEMINI_API_KEY` to environment variables
4. Deploy!

## 🎯 Usage

1. Paste any GitHub repository URL
2. Click "Scan"
3. Explore the interactive architecture map
4. View summary, tech stack, and entry points
5. Click nodes to explore components

## 📝 API Endpoints

- `POST /api/analyze` - Analyze a GitHub repository
  - Body: `{ "url": "https://github.com/owner/repo" }`
  - Returns: Repository info, AI summary, graph data

## 🎨 Customization

### Colors
Edit `tailwind.config.js` to customize the theme colors.

### Graph Settings
Modify `components/ForceGraph.tsx` to change:
- Node sizes and colors
- Link distances
- Force simulation parameters

## 🐛 Troubleshooting

**API Errors**: Ensure your Gemini API key is valid and has quota available.

**Rate Limits**: GitHub API has rate limits. For heavy usage, consider adding a GitHub token.

## 📄 License

MIT License - feel free to use for your hackathon!

---

Built with ❤️ for hackathons
