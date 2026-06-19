# CogniCO₂ - Indoor CO₂ Prediction Simulator

A Next.js web application that simulates indoor CO₂ buildup in dorm rooms with a real-time interactive whale mascot. Built with Next.js 15, Supabase, and deployed on Vercel.

## Features

- **Real-time CO₂ Simulation**: Watch CO₂ levels change based on room size, occupants, activities, and ventilation
- **Interactive Whale Mascot**: CSS-animated whale that reacts to CO₂ levels (happy → concerned → worried → panicked)
- **Smart Assessment**: Get instant feedback on room safety with personalized recommendations
- **Live Controls**: Adjust parameters during simulation and see immediate effects
- **Dark Mode**: Toggle between light and dark themes
- **Data Export**: Download simulation data as CSV
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Styling**: CSS Modules
- **Charts**: react-plotly.js
- **Deployment**: Vercel

## Prerequisites

- Node.js 18.17 or later
- npm or yarn
- A Supabase account (free tier works)

## Setup

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd cognico2-next
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor and run the following schema:

```sql
-- Users table is handled by Supabase Auth (auth.users)
-- We add a public profiles table for username mapping

CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.simulations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  username TEXT NOT NULL,
  room_volume REAL,
  occupants INTEGER,
  activity TEXT,
  ventilation TEXT,
  co2_rate REAL,
  steady_state REAL,
  assessment TEXT,
  simulation_started INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulations ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read all, insert/update own
CREATE POLICY "Public profiles viewable by everyone" ON public.profiles
  FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Simulations: users can only see their own
CREATE POLICY "Users can view own simulations" ON public.simulations
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own simulations" ON public.simulations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'username');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

3. Go to Project Settings → API and copy:
   - Project URL
   - `anon` public key

### 4. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your Supabase credentials:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 5. Configure Supabase Auth

1. Go to Authentication → URL Configuration
2. Add your site URL (for local dev: `http://localhost:3000`)
3. Add redirect URLs:
   - `http://localhost:3000/**`
   - Your production URL (e.g., `https://your-app.vercel.app/**`)

### 6. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import the repository in [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy!

Or use the Vercel CLI:

```bash
npm install -g vercel
vercel
```

### Post-deployment

Update Supabase Auth redirect URLs to include your production domain.

## Project Structure

```
cognico2-next/
├── src/
│   ├── app/                      # Next.js App Router pages
│   │   ├── api/                  # API routes
│   │   ├── dashboard/            # Main dashboard page
│   │   ├── signin/               # Sign in page
│   │   ├── signup/               # Sign up page
│   │   ├── layout.tsx            # Root layout
│   │   └── page.tsx              # Home page (redirects)
│   ├── components/               # React components
│   │   ├── Assessment/           # Room assessment results
│   │   ├── AuthForm/             # Sign in/up forms
│   │   ├── Dashboard/            # Simulation dashboard
│   │   ├── InputForm/            # Room input form
│   │   ├── Toast/                # Toast notifications
│   │   ├── Whale/                # CSS whale mascot
│   │   └── ui/                   # Reusable UI components
│   ├── lib/                      # Utilities and helpers
│   │   ├── co2/                  # CO₂ math engine
│   │   ├── hooks/                # Custom React hooks
│   │   └── supabase/             # Supabase clients
│   └── middleware.ts             # Auth middleware
├── public/                       # Static assets
└── package.json
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## CO₂ Math Engine

The simulation uses the following formulas:

- **Room volume**: `V = L × W × H` (m³)
- **Source rate**: `source = (N × G × 1000) / V / 60` (ppm/min)
  - N = occupants, G = CO₂ L/h per person
- **Steady state**: `C_steady = 420 + source / AER` (ppm)
- **Transient (AER > 0)**: `C(t) = C_steady + (C₀ - C_steady) × e^(-AER × t)`
- **Transient (AER ≈ 0)**: `C(t) = C₀ + source × t`

Where:
- AER = Air Exchange Rate (ventilation)
- C₀ = Initial CO₂ concentration
- t = Time in minutes

## Risk Levels

| Level | CO₂ (ppm) | Color | Whale State |
|-------|-----------|-------|-------------|
| Safe | < 1000 | Green | Happy |
| Moderate | 1000-1999 | Blue | Concerned |
| High | 2000-4999 | Amber | Worried |
| Dangerous | ≥ 5000 | Red | Panicked |

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT

## Acknowledgments

- Original Flask version by the CogniCO₂ team
- Whale mascot inspired by mochi characters
- CO₂ research based on indoor air quality standards
