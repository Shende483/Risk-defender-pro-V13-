
import { Card } from '@mui/material';
import Grid from '@mui/material/Grid';
import { MyAccountsDetails } from '../overview/cards-data/my-account-details';
import TradingviewChartAndData from '../overview/tradingview/TradingViewChartCard';

export function OverviewAnalyticsView() {
  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <Grid container spacing={3}>
          <Grid item lg={12} md={6} sm={6} xs={12}>
            <MyAccountsDetails  />
          </Grid>
        </Grid>
      </Grid>
      <Grid item xs={12} mb={3}>
        <Grid container spacing={3}>
          <Grid item lg={12} xs={12} md={12}>
            <Card>
              <TradingviewChartAndData />
            </Card>
          </Grid>
        </Grid>
      </Grid>
    </Grid>
  );
}