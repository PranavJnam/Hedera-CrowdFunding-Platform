# Hedera Crowdfunding Platform - Backend API

RESTful API for the Hedera Crowdfunding Platform built with Node.js, Express, and Hedera SDK.

## Features

- Campaign management (create, read, update)
- Contribution tracking
- Blockchain integration with Hedera
- MongoDB for off-chain data storage
- Admin dashboard APIs
- Real-time statistics

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Hedera SDK** - Blockchain integration
- **JWT** - Authentication (prepared for future use)

## Setup

### Prerequisites

- Node.js (v16+)
- MongoDB (local or Atlas)
- Hedera Testnet Account

### Installation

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
PORT=5000
NODE_ENV=development

HEDERA_ACCOUNT_ID=0.0.xxxxx
HEDERA_PRIVATE_KEY=your_private_key
HEDERA_NETWORK=testnet
CONTRACT_ID=0.0.xxxxx  # From contract deployment

MONGODB_URI=mongodb://localhost:27017/hedera-crowdfunding

JWT_SECRET=your_secret_here
JWT_EXPIRE=30d

CORS_ORIGIN=http://localhost:3000
```

### Running the Server

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

## API Endpoints

### Health Check

```
GET /health
```

Returns server status.

### Campaigns

#### Create Campaign
```
POST /api/campaigns
Body: {
  "title": "My Campaign",
  "description": "Campaign description",
  "fundingGoal": "10000000000",  // In tinybars
  "durationDays": 30,
  "category": 0,  // 0-8
  "ownerAddress": "0x...",
  "email": "optional@email.com",
  "name": "Optional Name"
}
```

#### Get All Campaigns
```
GET /api/campaigns?state=0&category=0&page=1&limit=20
```

Query parameters:
- `state` (optional): 0=Active, 1=Successful, 2=Failed, 3=Cancelled
- `category` (optional): 0-8
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

#### Get Single Campaign
```
GET /api/campaigns/:id
```

#### Get Campaign from Blockchain
```
GET /api/campaigns/:id/blockchain
```

#### Get User's Campaigns
```
GET /api/campaigns/user/:address
```

#### Get Campaign Progress
```
GET /api/campaigns/:id/progress
```

#### Update Campaign State
```
PUT /api/campaigns/:id/state
```

#### Withdraw Funds
```
POST /api/campaigns/:id/withdraw
Body: {
  "ownerAddress": "0x..."
}
```

#### Sync Campaign
```
POST /api/campaigns/:id/sync
```

### Contributions

#### Create Contribution
```
POST /api/contributions
Body: {
  "campaignId": 1,
  "contributorAddress": "0x...",
  "amount": "10",  // In HBAR
  "email": "optional@email.com",
  "name": "Optional Name"
}
```

#### Get Campaign Contributions
```
GET /api/contributions/campaign/:campaignId?page=1&limit=20
```

#### Get Campaign Statistics
```
GET /api/contributions/campaign/:campaignId/stats
```

#### Get User Contributions
```
GET /api/contributions/user/:address
```

#### Request Refund
```
POST /api/contributions/refund
Body: {
  "campaignId": 1,
  "contributorAddress": "0x..."
}
```

### Admin

#### Get Platform Statistics
```
GET /api/admin/stats
```

Returns:
- Total campaigns by state
- Total users
- Total contributions
- Total funds raised
- Recent campaigns and contributions

#### Get All Campaigns (Admin View)
```
GET /api/admin/campaigns?state=0&category=0&sortBy=createdAt&order=desc&page=1&limit=20
```

#### Get All Transactions
```
GET /api/admin/transactions?page=1&limit=50
```

#### Get Campaign Analytics
```
GET /api/admin/campaigns/:id/analytics
```

Returns detailed analytics including:
- Contribution timeline
- Unique contributors
- Average contribution
- Daily breakdown

## Data Models

### User
```javascript
{
  walletAddress: String,
  email: String,
  name: String,
  campaigns: [ObjectId],
  contributions: [ObjectId],
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Campaign
```javascript
{
  campaignId: Number,
  owner: ObjectId,
  ownerAddress: String,
  title: String,
  description: String,
  fundingGoal: String,
  deadline: Date,
  amountRaised: String,
  state: Number,
  category: Number,
  transactionHash: String,
  createdAt: Date,
  updatedAt: Date
}
```

### Contribution
```javascript
{
  campaign: ObjectId,
  campaignId: Number,
  contributor: ObjectId,
  contributorAddress: String,
  amount: String,
  transactionHash: String,
  timestamp: Date,
  refunded: Boolean,
  refundTransactionHash: String
}
```

## Error Handling

The API uses consistent error responses:

```json
{
  "success": false,
  "message": "Error description"
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `404` - Not Found
- `500` - Server Error

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| PORT | Server port | No | 5000 |
| NODE_ENV | Environment | No | development |
| HEDERA_ACCOUNT_ID | Hedera account ID | Yes | - |
| HEDERA_PRIVATE_KEY | Hedera private key | Yes | - |
| HEDERA_NETWORK | Hedera network | No | testnet |
| CONTRACT_ID | Smart contract ID | Yes | - |
| MONGODB_URI | MongoDB connection | Yes | - |
| JWT_SECRET | JWT secret key | No | - |
| CORS_ORIGIN | Allowed origin | No | http://localhost:3000 |

## Development

### Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Custom middleware
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   └── utils/           # Utility functions
├── server.js            # Entry point
├── package.json
└── .env
```

### Adding New Routes

1. Create controller in `src/controllers/`
2. Create route file in `src/routes/`
3. Import route in `server.js`

### Database

The API uses MongoDB for storing:
- User profiles
- Campaign metadata
- Contribution records

Blockchain is the source of truth for:
- Campaign states
- Fund amounts
- Transaction hashes

## Testing

Run tests:
```bash
npm test
```

## Deployment

### Heroku

1. Create Heroku app
2. Set environment variables
3. Deploy:
```bash
git push heroku main
```

### AWS/DigitalOcean

1. Set up Node.js environment
2. Install PM2:
```bash
npm install -g pm2
pm2 start server.js --name hedera-api
```

## Security Considerations

- Never commit `.env` file
- Use environment variables for sensitive data
- Implement rate limiting in production
- Add authentication middleware for admin routes
- Validate all user inputs
- Use HTTPS in production

## Troubleshooting

### MongoDB Connection Error
Ensure MongoDB is running and URI is correct.

### Hedera Connection Error
- Check account credentials
- Verify network (testnet/mainnet)
- Ensure sufficient HBAR balance

### Contract Interaction Fails
- Verify CONTRACT_ID is set
- Check contract is deployed
- Ensure operator account has permissions

## License

MIT

## Support

For issues or questions, contact: gandhi.qriocity@gmail.com
