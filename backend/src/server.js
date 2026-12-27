import { migrer } from './models/db.js';
import { app } from './app.js';

migrer();
const port = Number(process.env.PORT) || 4000;
// Express 5 transmet aussi les erreurs de démarrage à cette fonction.
app.listen(port, (erreur) => {
  if (erreur) {
    console.error(erreur.code === 'EADDRINUSE'
      ? `Le port ${port} est déjà utilisé par un autre programme. Choisissez-en un autre avec la variable PORT.`
      : erreur);
    process.exit(1);
  }
  console.log(`Tutorat FSTT : http://localhost:${port}`);
});
