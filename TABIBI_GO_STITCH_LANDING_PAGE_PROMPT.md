# Google Stitch Prompt: Tabibi Go Premium Healthcare-at-Home Landing Page

## Project brief

Design a complete, production-quality landing page for **Tabibi Go**, a premium healthcare-at-home platform for Egypt. The experience must feel calm, trustworthy, comfortable, modern, and professionally clinical. It should communicate that patients can discover verified healthcare professionals and receive high-quality care without leaving home.

This is a bilingual website concept with an Arabic-first RTL experience and an English LTR experience. Do not change or redesign the application's existing authentication flow, login page, or routing. Use the existing login page and public header as the primary visual references for the landing page.

Create the website in both **Light Mode** and **Dark Mode**, with complete, independent, intentionally balanced compositions for each mode. Do not simply invert the colors.

## Repository-verified design foundation

Use the following existing design system exactly. Do not introduce unrelated brand colors, typefaces, or component styles.

### Framework and layout

- The client is built with Next.js App Router, React, Tailwind CSS, and JavaScript/JSX.
- The public shell supports localized routes: Arabic defaults to `/`, English uses `/en`, and the application uses RTL for Arabic and LTR for English.
- The landing page belongs in the public route area and should use the existing public-header pattern.
- The existing public header is a sticky, translucent treatment over the page: a brand mark and name on one side, plus a language switcher and theme toggle on the opposite side, with a thin bottom border.
- The existing authentication shell is distraction-free: a 64px mobile header, an 80px desktop header, a centered 360px form column, and a large desktop-only visual panel. The login page uses the Tabibi Go mark, language/theme controls, one primary action, restrained supporting text, and a centered editorial-title treatment.
- Preserve CSS logical layout conventions in the design: use start/end alignment, start/end padding, and mirrored composition for RTL. Preserve Latin and Arabic legibility rather than mirroring text glyphs or medical numbers.

### Typography

- Primary Latin and Arabic sans-serif: **IBM Plex Sans Arabic**, supporting Arabic and Latin copy with weights 400, 500, 600, and 700.
- English editorial accent: **Instrument Serif Italic**.
- Arabic editorial accent: **Amiri**.
- On landing-page headlines, use IBM Plex Sans Arabic for the main copy and reserve Instrument Serif Italic or Amiri for a single emphasized word or phrase. Do not apply accent-serif styling to every heading.
- Headings should be tightly tracked, confident, and text-balanced. Body copy should be 16px or larger, with 1.5 to 1.6 line-height.
- Use clear hierarchy: display headline, section headline, supporting copy, labels, metadata, and small trust text.

### Brand palette

Keep the existing seven-color brand system and semantic token hierarchy.

**Light Mode**
- Page canvas / secondary surface: `#F7F7F8`
- Main surface: `#FFFFFF`
- Primary text: `#051B1D`
- Secondary text: `#3E5759`
- Muted text: `#617476`
- Primary deep teal: `#00666B`
- Primary hover: `#00575B`
- Primary pressed: `#004A4E`
- Primary soft surface: `#E6F2F2`
- Medium teal decorative accent: `#39A8AD`
- Soft orange accent: `#F2A65A`
- Borders: `#E3E8E8`, strong border `#C9D3D4`
- Input border: `#7E9193`
- Light overlay: dark teal black at 45% opacity

**Dark Mode**
- Deepest surface: `#031416`
- Page background: `#051B1D`
- Main card surface: `#0B2629`
- Secondary surface: `#0F2D30`
- Elevated surface: `#12353A`
- Main text: `#E8F1F1`
- Secondary text: `#A7BABB`
- Muted text: `#7F9596`
- Primary interactive color: `#39A8AD`
- Primary hover: `#5CC0C4`
- Aqua precision highlight: `#73FFFF`
- Decorative deep teal: `#00666B`
- Dark brand surface: `#003339`
- Dark overlay: black at 60% opacity

### Color discipline

- In Light Mode, use approximately 85% white/light-gray surfaces, 10% deep teal, and no more than 5% for the remaining accents.
- In Dark Mode, use layered dark teal surfaces, not pure black and never a full-theme color inversion.
- Deep Teal is the strongest Light Mode action color.
- Medium Teal is decorative in Light Mode and becomes the primary interactive color in Dark Mode.
- Aqua is limited in Dark Mode to tiny precision details such as focus rings, status dots, and active indicators. Never use it as body text or a full background.
- Soft Orange is a small supplementary accent only. Never use it for primary buttons or large text blocks.
- The visual hierarchy should come from whitespace, typography, borders, and surface elevation rather than excess color.

### Shapes, surfaces, and effects

- Use generous whitespace and a calm 4px-based spacing rhythm.
- Inputs and primary buttons use 8px rounded corners in the current app.
- Cards should usually use 12px to 18px rounded corners, never aggressive or sharp corners.
- Badges and verification pills are pill-shaped.
- Standard cards rest on a white or dark-teal surface with a thin border and no heavy shadow. Hovered interactive cards may use a medium shadow.
- Light shadows are soft and tinted with dark teal black. Dark shadows are deeper and include a subtle 1px white highlight at the top edge.
- The existing login mosaic is composed of 3-column-by-4-row organic tiles with:
  - circles
  - arch and bowl shapes
  - one-sided leaf shapes
  - petal shapes
  - logical rounded corners that automatically mirror in RTL
  - soft mist, teal, deep-teal, and peach tile tones
- Photo tiles show authentic smiling elderly people and a doctor or nurse at home. The tile imagery is cropped tightly to faces and patient interactions, not used as generic hospital stock.
- The existing mosaic uses staggered 700ms entrance motion with gentle scale and fade. Auth step changes use 240ms directional motion. Reduced-motion preferences disable these animations.
- Gradients are highly restrained. Use at most the existing brand gradient and dark glow:
  - Light brand gradient: `linear-gradient(135deg, #00666B 0%, #003339 100%)`
  - Dark glow: a very subtle aqua radial glow at the top center
- Do not use multiple decorative gradients, neon gradients, excessive glassmorphism, or gradients on standard buttons and cards.

## Main visual reference

The **login page is the main visual reference**. Translate its feeling into a public marketing website:

- The dark-teal-black and deep-teal trust language
- The quiet editorial title treatment
- The organic arched and leaf-shaped mosaic
- The warm, respectful elderly-care photography
- The centered, spacious composition
- The pill, rounded-rectangle, and logical-corner geometry
- The language and theme controls
- The calm 240ms interface transitions
- The balance of human warmth and clinical professionalism

Preserve the login page's visual identity. Do not turn the landing page into a blue medical template, a hospital corporate site, a dashboard, or a colorful AI-generated healthcare interface.

## Page structure

Design the following sections in this exact order.

### 1. Existing-style navbar

Create a refined responsive navbar that builds on the existing public header and auth header rather than introducing an unrelated navigation system.

- Sticky top position
- Tabibi Go arched mark and brand name
- Navigation items: Home, Services, How It Works, About Us, Become a Provider
- Utility items: language switcher, light/dark theme toggle
- Login in a quiet secondary style
- Get Started in one prominent deep-teal primary style in Light Mode and medium-teal style in Dark Mode
- Mobile layout: compact brand, menu trigger, language/theme controls, and a full-height or slide-down accessible menu
- Minimum 44px touch targets
- Light surface or translucent light surface in Light Mode
- Deep page-surface or near-black-teal translucent surface in Dark Mode
- Thin bottom border and subtle blur
- Keep the Login/Become a Provider hierarchy visually clear
- In RTL, mirror horizontal positions and active underline/direction details without changing icon meaning

### 2. Animated brand introduction

Place this section immediately after the navbar and before the main cinematic hero. It is a major brand moment, not a small banner.

- Give the section generous desktop height, approximately 420 to 520px, and an intentionally smaller but spacious mobile height.
- Build the composition around the existing login-page mosaic language:
  - large, soft, organic shapes
  - circle, arch, bowl, leaf, petal, and partially rounded geometry
  - substantial negative space
  - warm peach, mist, medium-teal, and deep-teal tones
- In Light Mode, use soft mist and pale teal shapes over the off-white canvas.
- In Dark Mode, use deeper teal shapes over the app background, with only a restrained aqua or soft-orange pinpoint for one highlight.
- Include the authentic human-care feeling through 2 to 4 photo cutouts inside organic frames. Use an elderly patient smiling at home or a professional nurse or doctor visiting a patient. Avoid generic stock imagery.
- Float the shapes slowly and continuously in different depths. Keep motion subtle, calm, and non-distracting.
- Shapes may drift 8 to 20px, rotate 1 to 3 degrees, and gently pulse in scale. Use staggered timing and ease-in-out curves.
- Use soft blur and transparency only around the shadow or depth layer, not across readable text.
- Animate the shapes as autonomous organic elements, not as a spinning geometric illustration.
- Center a short editorial copy block above or between the shapes:
  - Eyebrow: “Care that comes to you”
  - Headline: “Expert Care. Right at Your **Doorstep.**”
  - Supporting copy: “Tabibi Go brings trusted healthcare professionals directly to your home, making quality care more accessible, comfortable, and convenient.”
  - Primary CTA: “Explore Our Services”
- Emphasize the word “Doorstep” with Instrument Serif Italic in English or Amiri in Arabic.
- Keep text contrast at WCAG AA or higher and never place text directly over a low-contrast moving photo.
- Respect `prefers-reduced-motion`: the shapes remain visible as a static composition and all continuous floating stops.

### 3. Cinematic hero

Create a visually impressive, full-width cinematic healthcare-at-home hero after the brand introduction.

- Use a full-width, full-bleed video area with a high-quality still fallback.
- Footage: a professional nurse or clinician providing care to a patient inside a beautiful, modern, naturally lit home.
- Scene must communicate warmth, trust, compassion, competence, and authentic patient interaction.
- Show an elegant home interior, professional posture, attentive eye contact, and comfortable personal space.
- Use smooth, cinematic camera movement or slow ambient movement. Never use a chaotic medical montage.
- Apply only a directional theme-aware dark-teal overlay: a readable dark treatment behind text in both modes, not a decorative filter over the entire scene.
- Keep the main content at a calm start-aligned column, not centered over the video.
- Headline: “Professional Healthcare. Delivered to Your Home.”
- Supporting copy: “Book trusted healthcare professionals and receive personalized care without leaving the comfort of your home.”
- Include one primary CTA: “Find a Provider”
- Include a single secondary text or outline CTA if useful: “Explore Services”
- Maximum one strong primary button in the hero area.

#### Healthcare service search

Place an elegant premium search interface over the lower half or lower edge of the hero.

- One field labeled or placeholder: “Search a healthcare service”
- Optional location field: “Your location”
- Prominent search button with an existing-style icon and arrow
- Use a white or elevated surface in Light Mode and an elevated dark-teal surface in Dark Mode
- 8px or 12px controls, thin strong input borders, clear labels, and visible focus states
- Keep the search compact and wide enough for desktop; stack fields naturally on mobile
- Use native accessible labels and semantic form controls

Below the search interface, show compact visual service category cards:

- Home Nursing
- Doctor Visits
- Physiotherapy
- Lab Tests

Cards should be slim, integrated into the hero, and not compete with the headline. Each card needs a simple line icon, title, and subtle hover lift. Use 3-column or 4-column desktop layouts and 2-column horizontal-feeling mobile cards. Do not allow the cards to become an overcrowded second hero.

### 4. Top-rated healthcare providers

Create a premium “Top-Rated Healthcare Providers” section.

- Calm section heading and short trust-focused supporting copy
- Desktop: 3 or 4 provider cards in a clean horizontal grid
- Tablet: 2 cards
- Mobile: one main card per row or controlled horizontal snap carousel with clear navigation
- Each card includes:
  - realistic professional portrait
  - provider name
  - medical specialty
  - verification indicator with text or icon
  - 5-star or compact star-rating visualization
  - review count
  - experience information where available
  - “View Profile” or “Book Now” action
- Use direct, documentary-style portraits and clinical context. Avoid cartoon avatars, illustrated doctors, and repetitive stock poses.
- Cards use thin borders, clean white/dark surfaces, restrained spacing, and a subtle hover border/shadow.
- Verification uses a Deep Teal Light Mode marker or Medium Teal/Dark Aqua precision marker in Dark Mode, always paired with an explicit “Verified” label or verification icon.
- Ratings remain accessible: pair visual stars with text such as “4.9 from 128 reviews.”
- A featured card may have a soft brand surface or a small verification badge, but do not add exaggerated ribbons.

### 5. Healthcare services

Create an elegant responsive services showcase.

Possible and preferred service categories:

- Home Nursing
- Doctor Home Visits
- Physiotherapy
- Medical Laboratory Services

For each card:

- relevant editorial photograph or restrained clinical visual
- service title
- short, benefit-led description
- “Explore Service” CTA
- subtle hover interaction

Desktop: 2x2 editorial cards or an asymmetric 12-column composition. Tablet: 2 columns. Mobile: one intentional card per row or a controlled snap rail.

Do not use generic oversized icons instead of meaningful photography. Do not crowd the section with too many competing cards or excessive labels.

### 6. How Tabibi Go works

Create the section as a visually distinctive connected process/timeline.

Steps, in exact order:

1. **Find Your Service** — Choose the healthcare service you need.
2. **Choose Your Provider** — Explore trusted professionals and select the right provider.
3. **Receive Care at Home** — Book your appointment and receive professional care at your doorstep.

#### Timeline behavior

- Desktop: a horizontal connected timeline with large numbered plot markers and restrained service illustrations or mini interface previews.
- Mobile: a vertical timeline with logical start-to-end progression and enough spacing for readability.
- Include a thin neutral base line and an active line in deep teal for Light Mode or medium teal/aqua for Dark Mode.
- The active line must progressively fill as the user scrolls.
- Each marker should animate into view, gain the active brand color, and subtly scale or pulse once.
- Each step copy block and image/illustration should reveal smoothly with staggered timing.
- Use an understated scroll-triggered reveal, not a dramatic page transition.
- Timeline animation should be reversible or replay correctly when scrolling backward.
- Respect reduced-motion preferences: show the complete timeline and all content immediately.

Maintain the existing calm interface character. Use one-color line art or a few meaningful medical moments; avoid 3D medical illustrations and giant floating icons.

### 7. Why choose Tabibi Go

Create a trust-focused benefits section with a refined layout.

Possible benefits:

- Trusted Healthcare Professionals
- Healthcare at Your Doorstep
- Easy and Convenient Booking
- Transparent Pricing
- Comfortable Home Care
- Secure and Reliable Experience

Use a mix of:

- a strong editorial lead statement
- a clean 2-column or 3-column benefit grid
- elegant line icons
- subtle border or surface changes
- concise supporting copy

Avoid making this look like six identical cards. Use an asymmetric composition where useful: one large statement panel, one or two supporting benefit rows, and a quiet trust metric band.

All benefits should pair an icon with text and use no color alone to communicate trust or status.

### 8. Become a healthcare provider

Create a visually distinct recruitment section that remains within the same brand identity.

- Suggested headline: “Your Expertise Deserves a Wider Reach.”
- Supporting copy: “Join Tabibi Go and connect with patients who need your expertise. Grow your professional presence and make a meaningful difference through convenient home healthcare.”
- CTA: “Become a Provider”
- Speak to nurses, doctors, physiotherapists, and other eligible professionals.
- Use a premium healthcare-related image of a professional in an elegant, natural home-care setting.
- Design a strong asymmetric split: editorial copy on one side, cinematic portrait or composed clinical image on the other.
- Add small trust details such as flexible service areas or professional profile growth, only as interface copy—not fabricated regulatory claims.
- Use the existing brand gradient for one limited brand panel if needed, but keep ordinary surfaces flat.
- In Light Mode, use deep-teal typography and a soft brand surface.
- In Dark Mode, use an elevated dark-teal surface and medium-teal/aqua precision accents.
- Avoid recruiter dashboards and salary/growth-gimmick imagery.

### 9. Final call to action

End the main content with a memorable, warm conversion moment.

- Headline: “Better Healthcare Starts at Home.”
- Supporting copy: “Discover a more comfortable way to receive professional healthcare.”
- CTA: “Find Your Healthcare Provider”
- Use generous whitespace and one organic shape or patient-provider image, but do not reuse the previous sections as a direct copy.
- In Light Mode, use a pale brand surface or deep-teal brand panel.
- In Dark Mode, use a deep elevated panel with a subtle dark glow.
- Keep the conversion action singular and highly visible.

### 10. Footer

Create a luxury, comprehensive footer consistent with the theme.

Include:

- Tabibi Go arched logomark and short brand description
- Home
- Services
- How It Works
- About Us
- Login
- Become a Provider
- Healthcare services
- Contact information placeholders
- Social media links
- Copyright information
- Existing language and theme controls

Use a thin top border, organized columns, generous spacing, clear legal-link hierarchy, and a calm dark or near-white surface. Footer links should have minimum 44px touch areas on mobile and visible keyboard focus.

## Light and dark design specifications

### Light Mode

- 85% white and `#F7F7F8` surfaces
- `#051B1D` primary text
- `#00666B` primary actions and key links
- `#3E5759` supporting text
- `#617476` muted text
- Thin `#E3E8E8` borders
- Soft teal-black shadows
- Mist, pale teal, peach, and deep-teal mosaic treatments
- No Aqua text or Aqua fills
- Soft Orange appears only as a tiny complementary detail

### Dark Mode

- No pure-black foundation
- `#051B1D` page background
- `#0B2629` cards
- `#0F2D30` nested surfaces
- `#12353A` elevated surfaces
- `#E8F1F1` primary text
- `#A7BABB` supporting text
- `#39A8AD` primary actions
- `#73FFFF` only as rare precision/high-focus detail
- `#17393D` borders
- Deeper shadows with a subtle top highlight
- Deeper mist, teal, deep-teal, and brown-peach mosaic tones

Ensure both modes have at least 4.5:1 contrast for body text and 3:1 contrast for input/focus boundaries. Pair every status icon or verification indicator with text; never communicate status by color alone.

## Responsive behavior

### Desktop

- Set a comfortable maximum content width around 1120 to 1280px.
- Navbar: full navigation visible.
- Brand introduction: wide editorial composition with organic shapes around the centered copy.
- Hero: full-width and cinematic.
- Providers/services: 3 or 4 columns where appropriate.
- How It Works: horizontal timeline.
- Footer: multi-column.

### Tablet

- Navbar: compact menu trigger or retain only essential items.
- Brand introduction: two-part or overlapping composition with a prominent shape cluster.
- Hero: reduce headline size and maintain a clearly separated search panel.
- Providers/services: 2 columns.
- How It Works: horizontal if width allows, otherwise a strong vertical timeline.

### Mobile

- Minimum 320px viewport support and no horizontal overflow.
- Sticky navbar is compact and 56 to 64px tall.
- Brand introduction becomes a vertical composition with the text first and a smaller organic shape cluster behind or below it.
- Hero copy remains start-aligned and uses a controlled full-height or 620 to 720px composition.
- Search fields stack vertically.
- Compact service cards use 2 columns when readable, otherwise 1 column.
- Provider cards become 1 column or a snap carousel with accessible controls.
- Services become 1 column.
- How It Works becomes a vertical timeline.
- Benefits become a single column or a highly readable 2-column split for short items.
- Recruitment and final CTA become vertical compositions.
- Footer becomes 1 column or a 2-column utility grid.

## RTL and accessibility requirements

- Arabic is RTL and English is LTR.
- Use logical spacing and positioning so layouts mirror naturally.
- Keep all controls, labels, icons, and page landmarks localized.
- Preserve readable order for cards and timelines: the timeline visual should move in the reading direction.
- Phone numbers, service prices, IDs, and other alphanumeric values should remain directionally isolated in RTL.
- Use semantic headings, landmarks, labels, and alt text.
- Minimum 44x44px touch targets.
- Use a 2px visible focus ring with 2px offset; use deep teal in Light Mode and aqua in Dark Mode.
- Use accessible video fallback imagery and provide a text alternative for the hero.
- Do not rely on motion, color, or shape alone to convey state.
- Respect `prefers-reduced-motion` everywhere.
- All interactive elements need hover, focus, active, and disabled states.
- Search and form controls need visible labels or equivalent accessible names.
- Ensure no text overlaps the hero video or moving shapes.

## Visual language to avoid

- Generic hospital blue-and-white website
- Excessive glassmorphism
- Too many cards or overly dense feature grids
- Neon gradients or color overload
- Sharp aggressive corners
- Cartoon healthcare illustrations
- AI-dashboard visual clichés
- Unrelated purple, pink, or saturated blue brand accents
- Pure black in Dark Mode
- Decorative animation that reduces legibility
- Generic insurance or telehealth composition

## Final output request

Please create polished desktop, tablet, and mobile screen designs for this Tabibi Go landing page.

Deliver:

1. **Light Mode desktop landing page** showing all 10 sections in the specified order.
2. **Dark Mode desktop landing page** showing all 10 sections with the independent dark visual hierarchy described above.
3. **Light Mode mobile landing page** with a compact navbar, brand introduction, stacked hero, service search, cards, vertical timeline, and footer.
4. **Dark Mode mobile landing page** with the same structure and intentionally designed dark surfaces.
5. A **tablet-responsive interpretation** of the navbar, hero, provider cards, service cards, and timeline.
6. Both **Arabic RTL** and **English LTR** compositions, preserving the same hierarchy and theme identity.
7. Clear hover and focus-state styling for all buttons, links, cards, inputs, and utility controls.
8. One consistent visual system across all sections, not separate mini-brand designs.

The result should feel like a **premium, calm, editorial, high-trust healthcare-at-home brand** grounded in Tabibi Go's existing teal identity and the organic warmth of the login-page photo mosaic.
