# Hedera Crowdfunding Platform - Frontend

React-based frontend application for the Hedera Crowdfunding Platform.

## Features

- Browse and search campaigns
- Create new crowdfunding campaigns
- Contribute to campaigns with HBAR
- Wallet connection (simplified for testnet)
- Real-time campaign progress tracking
- User dashboard for created campaigns
- User dashboard for contributions
- Admin dashboard for platform oversight

## Tech Stack

- React 18
- React Router for navigation
- Axios for API calls
- Context API for state management
- CSS3 for styling

## Prerequisites

- Node.js (v16+)
- Backend API running on http://localhost:5000
- Smart contract deployed on Hedera

## Installation

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file:
```bash
cp .env.example .env
```

3. Configure environment variables in `.env`:
```env
REACT_APP_API_URL=http://localhost:5000
REACT_APP_HEDERA_NETWORK=testnet
REACT_APP_CONTRACT_ID=0.0.xxxxx  # From contract deployment
```

## Running the App

Development mode:
```bash
npm start
```

The app will open at `http://localhost:3000`

## Build for Production

```bash
npm run build
```

This creates an optimized production build in the `build/` directory.

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Header.js
│   └── CampaignCard.js
│
├── context/            # React Context for state management
│   └── WalletContext.js
│
├── pages/              # Page components
│   ├── Home.js
│   ├── CampaignDetails.js
│   ├── CreateCampaign.js
│   ├── MyCampaigns.js
│   ├── MyContributions.js
│   └── AdminDashboard.js
│
├── services/           # API integration
│   └── api.js
│
├── utils/              # Utility functions and constants
│   └── constants.js
│
├── App.js              # Main app component
├── App.css             # App styles
├── index.js            # Entry point
└── index.css           # Global styles
```

## Wallet Connection

The current implementation uses a simplified wallet connection for testing:

1. Click "Connect Wallet"
2. Enter your Hedera Account ID (format: 0.0.xxxxx)
3. The account is stored in localStorage

### Production Wallet Integration

For production, implement proper wallet integration:

**Option 1: HashConnect**
```bash
npm install hashconnect
```

**Option 2: Blade Wallet**
```bash
npm install @bladelabs/blade-web3.js
```

See `SETUP.md` for detailed integration instructions.

## Available Pages

### Home (`/`)
- Browse all campaigns
- Filter by state and category
- View campaign cards with progress

### Campaign Details (`/campaign/:id`)
- View full campaign details
- See contribution history
- Contribute to campaigns
- Withdraw funds (if owner)
- Request refunds (if failed)

### Create Campaign (`/create`)
- Form to create new campaigns
- Set funding goals, duration, category
- Submit to blockchain

### My Campaigns (`/my-campaigns`)
- View campaigns you created
- Track performance
- Manage your campaigns

### My Contributions (`/my-contributions`)
- View all your contributions
- Track campaign status
- Request refunds if eligible

### Admin Dashboard (`/admin`)
- Platform statistics
- All campaigns overview
- Transaction history
- Analytics

## API Integration

The app communicates with the backend API for:

- Campaign management
- Contribution tracking
- User data
- Admin statistics

API calls are centralized in `src/services/api.js`

## Styling

The app uses vanilla CSS with:
- Responsive grid layouts
- Card-based design
- Clean, modern UI
- Mobile-friendly components

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| REACT_APP_API_URL | Backend API URL | Yes |
| REACT_APP_HEDERA_NETWORK | Hedera network (testnet/mainnet) | Yes |
| REACT_APP_CONTRACT_ID | Smart contract ID | Yes |

## Deployment

### Vercel

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Deploy:
```bash
vercel
```

### Netlify

1. Install Netlify CLI:
```bash
npm install -g netlify-cli
```

2. Build and deploy:
```bash
npm run build
netlify deploy --prod
```

### Manual Deployment

1. Build the app:
```bash
npm run build
```

2. Upload the `build/` directory to your hosting provider

## Customization

### Branding

Update colors and styles in:
- `src/index.css` - Global styles
- `src/App.css` - Component styles

### Features

Add new features by:
1. Creating components in `src/components/`
2. Adding pages in `src/pages/`
3. Updating routing in `src/App.js`
4. Adding API calls in `src/services/api.js`

## Troubleshooting

### API Connection Failed

- Verify backend is running
- Check `REACT_APP_API_URL` in `.env`
- Check CORS settings in backend

### Wallet Not Connecting

- Ensure valid Account ID format (0.0.xxxxx)
- Check localStorage is enabled
- For production, implement proper wallet SDK

### Campaign Not Loading

- Verify CONTRACT_ID is correct
- Check backend has access to blockchain
- Ensure campaign exists

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Performance Optimization

- Lazy loading for routes
- Memoization for expensive components
- Debouncing for search/filters
- Image optimization

## Security

- Input validation on all forms
- XSS protection
- CSRF tokens (if using authentication)
- Secure wallet integration

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License

## Support

For issues or questions:
- Email: gandhi.qriocity@gmail.com
- Check backend logs
- Verify environment variables

## Learn More

- [React Documentation](https://reactjs.org/)
- [React Router](https://reactrouter.com/)
- [Hedera Documentation](https://docs.hedera.com)
