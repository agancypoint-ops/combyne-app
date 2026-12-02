# Combyne - Screen / Field / Flow Inventory

Source: https://app.combyne.com (web app), captured Dec 2, 2026 via cloud browser, logged-out state.
Screenshots in ./shots/. Scope rule from Ahmed: replicate everything exactly EXCEPT Combyne logo and their images/artwork.

NOTE: Web app is the limited version. Account creation is mobile-app-only ("Some actions have to be performed in the mobile app"). Logged-in screens (create outfit canvas, wardrobe, chat, notifications, settings, challenges creation) are inventoried from the Play Store listing + ToS for now, and marked [MOBILE-ONLY / NEEDS ACCOUNT].

---

## 0. Global shell (every page)

- Top bar (white, full width):
  - Left: logo (EXCLUDED - replace with placeholder) + wordmark "combyne"
  - Nav links: "Outfits" (active = black pill), "Shop" with red "BETA" badge, "Spotlight"
  - Right: "Download app" button (light gray pill), "Login" button (orange pill, white text)
- Left sidebar card (fixed, light background with faint clothing-line-art pattern):
  - Heading: "Start creating outfits yourself!"
  - Subtext: "Download Combyne app"
  - Two store badges: "GET IT ON Google Play", "Download on the App Store" (link to Play/App store)
  - "About Combyne" pill link with arrow icon -> https://www.combyne.com/
- Footer: "Explore Outfits" (/), "Explore Items" (/items), "Help Center" (help.combyne.com/en/), "About Us" (combyne.com/about), "Career at Combyne" (careers.combyne.com), "Imprint", "Privacy", "Policy" (terms-of-usage), logo link
- Cookie banner on first visit: text "This site uses third-party website tracking technologies in order to provide its services, constantly improve them and display advertisements according to your interests." + "Decline" / "Accept" buttons
- Page title/branding: "Combyne is an app to dress on your phone..."

## 1. Outfits feed - `/` (shot 01)

- Main heading: "Outfits created on Combyne"; subheading "Discover the latest creations"
- Tab pills: "Outfits" (active black) | "Shop BETA"
- Feed: grid of outfit cards. Each card:
  - Collage image (grid of fashion pieces)
  - Optional caption text (truncated with "..."), may include hashtags and emoji
  - Two small icon buttons overlay top-right of image (like + comment/save icons, unlabeled in AX tree)
  - Creator row: avatar, display name (e.g. "~adrianalimaaaa_13"), "created 5 hours ago", like count, comment count
- Pagination: "Next Page" and "Load more" buttons at bottom
- Clicking a card -> outfit detail `/outfits/{id}`; clicking creator -> profile `/{handle}`

## 2. Shop / Items explore - `/items` (shot 02)

- Heading: "Explore items on Combyne"; subheading "Discover the latest items"
- Tab pills: "Outfits" | "Shop BETA" (active black)
- Grid of item cards: product photo on light background; below: brand name + item name (e.g. "Stradivarius - WJ kurtka")
- Click -> item detail `/items/{id}`

## 3. Spotlight - `/spotlight` (shot 03)

- Crown icon above heading
- Heading: "weekly_spotlight" (NOTE: web shows raw i18n keys - actual app copy is localized; key names observed: weekly_spotlight, spotlight_description, spotlight_scoring_explanation, spotlight_points.other, SPOTLIGHT_LIVE, SPOTLIGHT_ENDS)
- Subheading: "spotlight_description"
- Tab pills: "Outfits" (active) | "Items" | "Challenges"
- Info bar: "spotlight_scoring_explanation" with ? help icon
- Status bar: red "SPOTLIGHT_LIVE" badge (left), "SPOTLIGHT_ENDS" (right)
- Leaderboard rows: rank number (1, 2, 3...) in rounded pill, avatar, display name, "spotlight_points.other" points label, chevron-right button (opens their profile)
- Decorative confetti dots background

## 4. Outfit detail - `/outfits/{id}` (shot 04)

- Left/center: large collage image; button "See items in this creation"
- "Items in this creation:" heading; grid of items used: each item thumbnail + creator row (avatar, name, "Item Creator" label); item links -> `/items/{id}`
- Right card:
  - "CREATED BY" label, creator avatar + display name, "created 5 hours ago"
  - Counters: heart icon + like count (47), speech bubble icon + comment count (28)
  - Caption block: full caption text with @mentions, hashtags, emoji
- "Comments" heading; comment list: avatar, display name, relative time ("1 hours ago"), comment text (may contain @mentions)
- (Logged out: no comment box visible - likely login-gated)

## 5. Item detail - `/items/{id}` (shot 06)

- Center: large item image in rounded card
- Right card: creator avatar + name, "Item Creator" label; "More items from {name}" with up to 3 thumbnails; "Show all items" button (gray pill)
- Below: "Creations with this item:" heading + grid of outfit cards using the item

## 6. User profile - `/{handle}` (shot 05)

- Banner block (solid color when no banner image; users can have banner images)
- Circular avatar overlapping banner bottom-left
- Display name (large), "@handle" below
- Stats: "492 Following" | "690 Followers" (bold number + gray label)
- "+ Follow" button (white pill, black border)
- "Bio" heading + bio text (emoji ok)
- Tab pills: "Outfits" (active) | "Items" | "Challenges"
- Grid of the user's outfit cards (2 columns observed)

## 7. Login modal (over any page)

- Close X button (top-right of modal)
- Title: "Log in to Combyne"
- Form: textbox "Username", textbox "Passsword" (sic - their typo in placeholder)
- Link: "Forgotten your password?" -> /password-reset
- Button: "Login"
- Divider: "OR"
- Social buttons: "Continue with Apple" / "Continue with Google" / "Continue with Facebook" (each with provider icon)
- Footer line: "Don't have an account? " + "Sign up" button
- Clicking "Sign up" -> modal: heading "Download the app!", text "Some actions have to be performed in the mobile app. Please go ahead and download the Combyne app.", Play Store + App Store badges. [WEB LIMITATION - our clone should offer real sign-up]

## 8. Password reset - `/password-reset`

- Heading: "Forgot your password?"
- Text: "Don't worry, we all forget our password sometimes! Enter your E-Mail below."
- Form: label "Your E-Mail" + textbox, button "Reset password"
- "Need help?" + link "Contact our support team" -> help.combyne.com/en/

## 9. [MOBILE-ONLY / NEEDS ACCOUNT] From Play Store listing + ToS

- Sign-up: email OR Apple/Google/Facebook/Twitter; fields: username, valid email; age 16+ (under 18 needs parent consent); ToS acceptance
- Combyner (outfit creator): virtual dressing room, drag pieces onto canvas, 35+ categories (tops, dresses, shoes, jeans, skirts, accessories...), search by designer/brand/sale
- Virtual wardrobe: save favorite items and outfits, name collections by event/style ("Collections")
- Social: follow users/bloggers/brands, feed of followed creators, comments, likes, instant feedback
- Chat: share looks in chat, quick feedback
- Fashion challenges: create own challenge (set rules + topic), rate others' looks, most likes wins
- Fashion match: "style soulmate" matching
- Online shopping: buy items via 50+ partner shops, one-click forward to shop
- AI feature: background removal for imported personal items
- Premium (paid, via app stores): full feature access; monthly or fixed-term subscription, managed in Settings > Subscription
- Free version shows ads (banners, full-screen, sponsor logos)
- Languages: English, Spanish, German

## Build notes

- Clone must NOT use Combyne logo or their artwork/images (Ahmed's instruction). Use original placeholder branding + user-generated/placeholder imagery.
- Web app's raw i18n keys on Spotlight are their bug, not a spec; use sensible English copy.
- Sign-up must exist in our clone (web sign-up is blocked in theirs).
