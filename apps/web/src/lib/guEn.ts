/**
 * Gujarati UI text → English. The pages are written with Gujarati labels; when the user's
 * language is not Gujarati, every Gujarati string the app renders is looked up here
 * (see src/i18n-jsx). Missing entries simply stay Gujarati.
 */
export const GU_EN: Record<string, string> = {
  // common
  'બંધ કરો': 'Close', 'સેવ કરો': 'Save', 'સેવ થયું': 'Saved', 'બદલો': 'Edit', 'કાઢો': 'Delete', 'કાઢી નાખો': 'Delete', 'કાઢી નાખ્યું': 'Deleted',
  'રદ કરો': 'Cancel', 'શોધો': 'Search', 'નવું': 'New', 'નવી': 'New', 'બધા': 'All', 'આજે': 'Today', 'પાછળ': 'Previous', 'આગળ': 'Next',
  'તારીખ': 'Date', 'તારીખ પસંદ કરો': 'Select date', 'કેલેન્ડર ખોલો': 'Open calendar', 'તારીખથી – તારીખ સુધી': 'From – to date', 'તારીખથી – સુધી પસંદ કરો': 'Select from – to',
  'તારીખથી': 'From date', 'તારીખ સુધી': 'To date', 'સુધી': 'To', 'થી': 'to', 'દિવસ': 'days', 'નામ': 'Name', 'મોબાઇલ': 'Mobile', 'કંપની': 'Company', 'શહેર': 'City', 'નોંધ': 'Note',
  'ઇચ્છા હોય તો': 'Optional', 'પસંદ કરો…': 'Select…', 'રકમ ₹': 'Amount ₹', 'કેવી રીતે': 'Mode', 'ભાવ ₹': 'Rate ₹', 'ભાવ': 'Rate', 'કુલ': 'Total', 'મળ્યા': 'Received', 'મળેલ': 'Received',
  'બાકી': 'Due', 'બાકી રકમ': 'Due amount', 'કુલ બાકી': 'Total due', 'કુલ મળ્યા': 'Total received', 'કુલ ચાર્જ': 'Total charge', 'ચૂકવ્યું': 'Paid', 'જૂના': 'Past', 'આવનારા': 'Upcoming',
  'Menu ખોલો': 'Open menu', 'Menu નાનું કરો': 'Collapse menu', 'મેસેજ મોકલો': 'Send message', 'WhatsApp પર મોકલો': 'Send on WhatsApp', 'WhatsApp ખોલો': 'Open WhatsApp', 'API થી મોકલો': 'Send via API',
  'ખાલી': 'Free', 'રજા': 'Off day', 'બુક': 'Booked', 'બુક છે': 'is booked', 'સમય': 'Time', 'સ્થિતિ': 'Status', 'પ્રસંગ': 'Event', 'સર્વિસ': 'Service', 'હિસાબ': 'Account',
  // labels
  'દિવસ પ્રમાણે': 'Per day', 'Slot પ્રમાણે': 'Per slot', 'કલાક': 'Hour', 'નંગ': 'Qty', 'વ્યક્તિ': 'Person', 'પૂછપરછ': 'Inquiry', 'હોલ્ડ': 'Hold', 'કન્ફર્મ': 'Confirmed', 'પૂરું': 'Done', 'રદ': 'Cancelled',
  'રોકડ': 'Cash', 'બેંક': 'Bank', 'ચેક': 'Cheque', 'મળ્યું': 'Received', 'ચાલુ': 'In progress', 'આપ્યું': 'Delivered', 'Morning (સવાર)': 'Morning', 'Evening (સાંજ)': 'Evening', 'સવાર': 'Morning', 'સાંજ': 'Evening',
  'પૂછપરછ / હોલ્ડ': 'Inquiry / Hold',
  // party / payment
  'પાર્ટી': 'Party', 'પાર્ટી:': 'Party:', 'પાર્ટી સેવ થઈ': 'Party saved', 'પાર્ટી બદલો': 'Edit party', 'નવી પાર્ટી': 'New party', '+ નવી પાર્ટી': '+ New party', 'નવી પાર્ટી ઉમેરો': 'Add new party',
  'WhatsApp (અલગ હોય તો)': 'WhatsApp (if different)', 'કેલેન્ડરમાં આ પાર્ટીનો રંગ': 'Party colour in calendar', 'પાર્ટીનો રંગ': 'Party colour', 'બીજો કોઈ પણ રંગ': 'Any other colour', 'બીજો રંગ પસંદ કરો': 'Pick another colour', 'બીજો રંગ': 'Other colour',
  'પેમેન્ટ સેવ થયું': 'Payment saved', 'પેમેન્ટ સેવ થયું ✓': 'Payment saved ✓', 'પાર્ટીને WhatsApp મોકલ્યો': 'WhatsApp sent to party', 'પાર્ટીને આ મેસેજ મોકલો:': 'Send this message to the party:',
  'પેમેન્ટ મળ્યું': 'Payment received', 'પેમેન્ટ': 'Payment', 'પેમેન્ટ ·': 'Payment ·', 'પાર્ટી હટાવી': 'Party removed', 'નામ, મોબાઇલ, શહેર…': 'Name, mobile, city…', 'કોઈ પાર્ટી નથી': 'No parties', 'પાર્ટી કાઢો': 'Delete party',
  'હજી કોઈ વ્યવહાર નથી': 'No transactions yet', 'ફક્ત બાકી': 'Only due', 'બાકીનો QR': 'Due QR', 'ખાતું (બુકિંગ + પેમેન્ટ)': 'Ledger (bookings + payments)', 'ને કાઢી નાખવી છે?': ': delete this party?',
  'પાર્ટીનું નામ શોધો…': 'Search party name…', 'આ સમયમાં કોઈ પેમેન્ટ નથી': 'No payments in this period', 'પેમેન્ટ કાઢી નાખવું છે?': 'Delete this payment?', 'કોઈ પેમેન્ટ નથી': 'No payments',
  'Settings → WhatsApp માં API ચાલુ કરી "પેમેન્ટ મળે ત્યારે રસીદ મોકલો" on કરશો તો આ મેસેજ જાતે જ જશે. મેસેજનું format પણ ત્યાંથી બદલાય.': 'Turn on the API and "Send receipt on payment" in Settings → WhatsApp to send this automatically. The message format can be changed there too.',
  // photos / QR
  'ફોટો': 'Photos', 'અપલોડ': 'Uploading', 'ફોટો ઉમેર્યા': 'photos added', 'આ ફોટો કાઢી નાખવો છે?': 'Delete this photo?', 'બુકિંગ સેવ થશે ત્યારે ફોટો અપલોડ થશે.': 'Photos upload when the booking is saved.',
  'કેમેરા': 'Camera', 'ગેલેરી': 'Gallery', 'ફોન પર': 'On phone', 'QR શેર કરો': 'Share QR', 'QR ડાઉનલોડ': 'Download QR', 'નો UPI QR': 'UPI QR', 'નો QR': 'QR', 'ને WhatsApp': 'WhatsApp',
  'QR માટે Business profile (Settings → Business) માં': 'For the QR, add your', 'નાખો.': 'in Settings → Business.',
  // booking form
  'પાર્ટી / કંપની': 'Party / Company', 'પાર્ટી પસંદ કરો': 'Select party', 'નામ કે મોબાઇલ લખો': 'Type name or mobile', 'Couple નું નામ': 'Couple name', 'જેમ કે: રાહુલ & પ્રિયા (ઇચ્છા હોય તો)': 'e.g. Rahul & Priya (optional)',
  'દરેક લાઇનમાં તારીખ અને સર્વિસ પસંદ કરો': 'Select date and service in every row', 'આપવાની તારીખ પસંદ કરો': 'Select delivery date', 'બુકિંગ સેવ થયું': 'Booking saved', 'આ દિવસે રજા છે': 'Off day',
  'Full Day ખાલી નથી (સવાર કે સાંજ બુક છે)': 'Full Day not free (morning or evening booked)', 'તારીખ ખાલી નથી': 'Date not free', 'Inquiry સેવ કરો': 'Save inquiry', 'Hold સેવ કરો': 'Save hold',
  'આ લાઇન કાઢો': 'Remove this row', 'ગરબા, રિસેપ્શન…': 'Garba, Reception…', 'સ્થળ (Venue)': 'Venue', 'આપવાની તારીખ (એડિટિંગ)': 'Delivery date (editing)', 'કુલ રકમ (Lumpsum) ₹': 'Total amount (Lumpsum) ₹',
  'ટ્રાન્સપોર્ટ / બીજા ચાર્જ ₹': 'Transport / other charges ₹', 'ડિસ્કાઉન્ટ ₹': 'Discount ₹', 'એડવાન્સ ₹': 'Advance ₹', 'Remark / નોંધ': 'Remark / Note',
  'જેમ કે: સ્ટેજ 6 વાગ્યા સુધી તૈયાર, લાઇટ વધારે જોઈએ…': 'e.g. Stage ready by 6, extra lights…', 'જેમ કે: 250 GB, 2 Pendrive': 'e.g. 250 GB, 2 pendrives', '✓ ખાલી છે': '✓ Free',
  'આ જ દિવસે બીજી સર્વિસ': 'Another service same day', 'બીજી તારીખ ઉમેરો': 'Add another date', 'લાઇનોનો સરવાળો (': 'Rows total (', 'એડવાન્સ મળ્યું (ઇચ્છા હોય તો)': 'Advance received (optional)',
  'Lumpsum total લખવો છે': 'Enter a lumpsum total', 'Data Delivered (ડેટા આપી દીધો)': 'Data Delivered', 'પ્રસંગ / સ્થળ': 'Event / Venue',
  // booking view / list
  'બુકિંગ': 'Booking', 'WhatsApp મોકલવા માટે મૂક્યું': 'Queued for WhatsApp', 'બુકિંગ રદ કરવું છે?': 'Cancel this booking?', 'તારીખો ફરી ખાલી થઈ જશે. મળેલા પેમેન્ટ પાર્ટીના ખાતામાં રહેશે.': 'The dates become free again. Payments stay in the party ledger.',
  'બુકિંગ કાઢી નાખવું છે?': 'Delete this booking?', 'આ પાછું નહીં આવે.': 'This cannot be undone.', 'આપવાની તારીખ': 'Delivery date', 'આપવાનું': 'Delivery', 'બીજા ચાર્જ': 'Other charges', 'ડિસ્કાઉન્ટ': 'Discount',
  'ડિપોઝિટ (પાછી આપવાની)': 'Deposit (refundable)', 'કામની સ્થિતિ': 'Work status', 'Data Delivered મેસેજ મોકલો': 'Send Data Delivered message', 'કન્ફર્મ કરો': 'Confirm', 'બુકિંગ રદ કરો': 'Cancel booking',
  'પાર્ટી, બુકિંગ નં, સ્થળ…': 'Party, booking no, venue…', 'કોઈ બુકિંગ નથી': 'No bookings',
  // calendar
  'રવિ': 'Sun', 'સોમ': 'Mon', 'મંગળ': 'Tue', 'બુધ': 'Wed', 'ગુરુ': 'Thu', 'શુક્ર': 'Fri', 'શનિ': 'Sat',
  'જાન્યુઆરી': 'January', 'ફેબ્રુઆરી': 'February', 'માર્ચ': 'March', 'એપ્રિલ': 'April', 'મે': 'May', 'જૂન': 'June', 'જુલાઈ': 'July', 'ઑગસ્ટ': 'August', 'સપ્ટેમ્બર': 'September', 'ઑક્ટોબર': 'October', 'નવેમ્બર': 'November', 'ડિસેમ્બર': 'December',
  'આ દિવસે કોઈ બુકિંગ નથી': 'No bookings on this day', 'રજા કાઢો (બુકિંગ ચાલુ કરો)': 'Remove off day (allow bookings)', 'આ દિવસે રજા રાખો': 'Mark as off day', 'મહિનો': 'Month', 'અઠવાડિયું': 'Week',
  'પાર્ટી, સ્થળ, આઇટમ…': 'Party, venue, item…', 'પાર્ટી, સ્થળ, આઇટમ શોધો…': 'Search party, venue, item…', 'પૂરું બુક': 'Fully booked', 'થોડું બાકી': 'Partly free', '· ખાલી તારીખ પર double-click = નવું બુકિંગ': '· double-click a free date = new booking',
  'આવનારા બુકિંગ': 'Upcoming bookings', 'કોઈ આવનારું બુકિંગ નથી': 'No upcoming bookings', 'કોઈ Hold બુકિંગ નથી': 'No hold bookings', 'કોઈ Inquiry નથી': 'No inquiries',
  // items
  'LED, ફોટો': 'LED, Photo', 'ફાર્મ, હૉલ': 'Farm, Hall', 'એડિટિંગ': 'Editing', 'આઇટમ બદલો': 'Edit item', 'નવી આઇટમ / સર્વિસ': 'New item / service', 'અઠવાડિયે કેટલા': 'Per week', 'મહિને કેટલા': 'Per month',
  'સ્ટોક નંગ = એક દિવસમાં કેટલા બુકિંગ લઈ શકો (જેમ કે 2 LED, 2 ફોટોગ્રાફર). તેના પરથી ખાલી તારીખો ગણાશે.': 'Stock = how many bookings you can take in a day (e.g. 2 LEDs, 2 photographers). Free dates are worked out from this.',
  'દરેક તારીખના slot અલગ બુક થશે. Slot નો ભાવ ખાલી રાખો તો ઉપરનો ભાવ લાગશે.': 'Each slot of a date is booked separately. Leave a slot rate empty to use the rate above.',
  'આપવાની તારીખ પ્રમાણે ગણાશે: આ સંખ્યા પૂરી થાય પછી તે અઠવાડિયું/મહિનો ભરેલો ગણાશે. 0 = મર્યાદા નહીં.': 'Counted by delivery date: once this number is reached the week/month is full. 0 = no limit.',
  'બુકિંગનો પ્રકાર': 'Booking type', 'જેમ કે: LED વોલ, ફોટોગ્રાફી, ફાર્મ હાઉસ': 'e.g. LED wall, Photography, Farm house', 'એકમ': 'Unit', 'સ્ટોક નંગ': 'Stock qty', 'slot નામ': 'Slot name', 'slot કાઢો': 'Remove slot',
  'કેલેન્ડરમાં રંગ': 'Calendar colour', 'આઇટમ / સર્વિસ': 'Items / Services', 'તમે જે ભાડે આપો કે કામ કરો તે': 'What you rent out or work on', 'હજી કોઈ આઇટમ નથી': 'No items yet',
  'LED, ફોટોગ્રાફી, ફાર્મ હાઉસ… જે ભાડે આપો તે ઉમેરો': 'Add what you offer: LED, photography, farm house…', 'આઇટમ કાઢી નાખવી છે?': 'Delete this item?', 'slot ઉમેરો': 'Add slot', 'આઇટમ ઉમેરો': 'Add item', 'સ્ટોક': 'Stock',
  '— જૂના બુકિંગમાં વપરાઈ હશે તો ફક્ત છુપાવાશે.': '— if used in old bookings it is only hidden.',
  // login / start
  'બુકિંગ, કેલેન્ડર, બાકી લેણું અને ખાલી તારીખો WhatsApp પર — મોબાઇલથી.': 'Bookings, calendar, dues and free dates on WhatsApp — from your phone.', 'કઈ તારીખ ખાલી છે તે કેલેન્ડરમાં તરત દેખાય': 'See free dates on the calendar at a glance',
  'ખાલી તારીખો અને બાકીની યાદ WhatsApp પર': 'Free dates and reminders on WhatsApp', 'LED / રેન્ટલ': 'LED / Rental', 'LED, સાઉન્ડ, લાઇટ': 'LED, sound, light', 'ફોટોગ્રાફર': 'Photographer', 'શૂટ, ડ્રોન': 'Shoot, drone',
  'વિડિયો એડિટર': 'Video editor', 'એડિટિંગ, આલ્બમ': 'Editing, album', 'ફાર્મ હાઉસ / હૉલ': 'Farm house / Hall', 'સવાર, સાંજ, રાત slot': 'Morning, evening, night slots', 'ડેકોર / મેકઅપ': 'Decor / Make-up',
  'પ્રસંગ પ્રમાણે': 'Per event', 'બીજું': 'Other', 'જાતે ઉમેરો': 'Add yourself', 'તમારો બિઝનેસ શું છે?': 'What is your business?', 'પસંદ કરો એટલે નમૂનાની આઇટમ અને ભાવ આપમેળે ઉમેરાશે. પછી ગમે ત્યારે બદલી શકો.': 'Pick one to add sample items and rates. You can change them any time.',
  // reports / share
  'બુકિંગ રકમ': 'Booking amount', 'બાકી (પાર્ટી પ્રમાણે)': 'Due (by party)', 'રિપોર્ટ': 'Reports', 'પાર્ટીનું નામ / મોબાઇલ શોધો…': 'Search party name / mobile…', 'કોઈ બાકી નથી': 'Nothing due', 'CSV ડાઉનલોડ': 'Download CSV',
  'કુલ મળેલ (': 'Total received (', 'કુલ બાકી ·': 'Total due ·', '· મળ્યા': '· received', 'કોને મોકલવું (પાર્ટી કે નવો નંબર)': 'Send to (party or new number)', 'નામ અથવા મોબાઇલ નંબર': 'Name or mobile number',
  'નંબર વગર': 'Without number', 'આ મહિનો': 'This month', 'આવતા 3 મહિના': 'Next 3 months', '6 મહિના': '6 months', 'ખાલી તારીખો (': 'Free dates (', ') — ટૅપ કરી કાઢો': ') — tap to remove', 'બધી પાછી': 'Restore all',
  'આ સમયમાં કોઈ તારીખ ખાલી નથી': 'No free dates in this period', 'ખાલી તારીખો': 'Free dates', 'સવાર / સાંજ ખાલી હોય તે તારીખો પણ ઉમેરો': 'Also include half-day free dates',
  // settings
  'WhatsApp મેસેજમાં તમારું નામ અને ફોન': 'Your name and phone in WhatsApp messages', 'Full Day બુકિંગ હોય તો પણ Morning / Evening બુક થવા દો': 'Allow Morning / Evening on a date with a Full Day booking',
  'જેમ કે: લગ્ન બપોર પછી છે તો સવારે બીજું કામ લઈ શકાય. બંધ હોય ત્યારે Full Day આખો દિવસ રોકે છે.': 'e.g. the wedding is in the afternoon, so the morning can take other work. When off, a Full Day blocks the whole day.',
  'નામ (Photographer / Owner)': 'Name (Photographer / Owner)', 'મેસેજનું icon': 'Message icon', 'નામની બંને બાજુ (ખાલી રાખો તો icon નહીં)': 'Both sides of the name (empty = no icon)', 'Tagline (છેલ્લી લાઇન)': 'Tagline (last line)',
  'Equipment મથાળું': 'Equipment heading', 'ખાલી તારીખોના મેસેજમાં footer પહેલાં': 'Before the footer in the free dates message', 'Equipment (એક લાઇનમાં એક)': 'Equipment (one per line)', 'બુકિંગના નિયમ': 'Booking rules',
  'WhatsApp મેસેજ પ્રોફાઇલ': 'WhatsApp message profile', 'બુકિંગ કન્ફર્મેશન અને ખાલી તારીખોના મેસેજમાં આ વિગતો જશે.': 'These details go into booking confirmation and free dates messages.', 'પેમેન્ટ રસીદ': 'Payment receipt',
  'બાકીની યાદ': 'Due reminder', 'બુકિંગ, રસીદ, બાકીની યાદ અને ખાલી તારીખો WhatsApp પર': 'Bookings, receipts, reminders and free dates on WhatsApp', 'બુકિંગ સેવ થાય ત્યારે confirmation મોકલો': 'Send confirmation when a booking is saved',
  'પાર્ટીનો મોબાઇલ હોય અને WhatsApp ચાલુ હોય ત્યારે': 'When the party has a mobile and WhatsApp is on', 'પેમેન્ટ મળે ત્યારે રસીદ મોકલો': 'Send receipt on payment', '= પસંદ કરેલી ખાલી તારીખો.': '= the selected free dates.',
  'Default સર્વિસ': 'Default service',
  'નવા બુકિંગ અને ક્વોટેશનમાં આ સર્વિસ જાતે જ ભરાઈ જશે (ભાવ સાથે). જોઈએ તો ત્યાંથી કાઢી શકાય.': 'Filled in automatically (with its rate) on every new booking and quotation. You can still remove it there.',
  'Quotation (ભાવપત્રક) ચાલુ કરો': 'Turn on Quotations',
  'Menu માં Quotations આવશે: સાદું quotation બનાવી રંગીન PDF તરીકે WhatsApp પર મોકલી શકાશે. Logo, બેંક, UPI અને Terms આ પેજ પરથી જ PDF માં આવશે.': 'Adds Quotations to the menu: make a simple quotation and send it as a colourful PDF on WhatsApp. Logo, bank, UPI and terms on this page go into the PDF.',
  'આ પાર્ટીના બુકિંગ કે પેમેન્ટ છે, એટલે કાઢી શકાય નહીં.': 'This party has bookings or payments, so it cannot be deleted.',
};
