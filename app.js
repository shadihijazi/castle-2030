import { app } from 'nitron';

app.init({
  name: 'Castle 2030',
  packageId: 'com.castlelab.castle2030',
  version: '2.0.0',
  entry: 'web/index.html',
  orientation: 'landscape',
  statusBar: false,
  permissions: ['INTERNET'],
  icon: {
    src: './web/assets/icon.png',
    background: '#080B18'
  }
});
