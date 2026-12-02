import { LocaleConfig } from 'react-native-calendars';

// Suomenkieliset kuukaudet ja viikonpäivät react-native-calendars-kalenteriin
LocaleConfig.locales.fi = {
  monthNames: [
    'Tammikuu', 'Helmikuu', 'Maaliskuu', 'Huhtikuu', 'Toukokuu', 'Kesäkuu',
    'Heinäkuu', 'Elokuu', 'Syyskuu', 'Lokakuu', 'Marraskuu', 'Joulukuu',
  ],
  monthNamesShort: [
    'tammi', 'helmi', 'maalis', 'huhti', 'touko', 'kesä',
    'heinä', 'elo', 'syys', 'loka', 'marras', 'joulu',
  ],
  dayNames: ['sunnuntai', 'maanantai', 'tiistai', 'keskiviikko', 'torstai', 'perjantai', 'lauantai'],
  dayNamesShort: ['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'],
  today: 'Tänään',
};
LocaleConfig.defaultLocale = 'fi';
