# Design Guidelines: Plivo IVR Demo System

## Design Approach
**System Selection**: Material Design (adapted)
**Rationale**: Technical demonstration tool requiring clarity, professional presentation, and efficient interaction patterns. Material Design provides structured components ideal for form-heavy, utility-focused applications.

## Core Design Elements

### Typography
**Font Family**: Inter (via Google Fonts CDN)
- Primary: Inter (400, 500, 600 weights)

**Type Scale**:
- Page Title: 2.5rem (40px), font-weight 600
- Section Headers: 1.5rem (24px), font-weight 600
- Component Labels: 0.875rem (14px), font-weight 500, uppercase, letter-spacing 0.05em
- Body Text: 1rem (16px), font-weight 400
- Helper Text: 0.875rem (14px), font-weight 400
- Button Text: 0.938rem (15px), font-weight 500

### Layout System
**Spacing Primitives**: Tailwind units of 2, 4, 6, 8, 12, 16
- Component padding: p-6
- Section gaps: gap-8
- Form field spacing: space-y-6
- Card padding: p-8
- Button padding: px-6 py-3

**Grid System**:
- Single column layout, max-w-2xl centered container
- Two-column split for IVR flow visualization (grid-cols-2 gap-8)
- Responsive: Stack to single column on mobile

### Component Library

**Primary Layout**:
- Clean dashboard-style single page application
- Centered container (max-w-4xl mx-auto px-6)
- Top navigation bar with logo/title
- Main content area with distinct sections for call initiation and IVR flow display

**Call Initiation Card**:
- Elevated card component (rounded-lg border shadow-sm)
- Phone number input field (full width, large touch targets)
- Country code selector (dropdown, prepended to input)
- "Initiate Call" primary action button (full width on mobile, auto width on desktop)
- Call status indicator (inline with button after initiation)

**IVR Flow Visualization**:
- Multi-level tree diagram showing call flow
- Level 1 (Language Selection) and Level 2 (Action Selection) clearly separated
- Visual connectors between levels using border elements
- Each menu option displayed as compact card with:
  - Option number badge
  - Option description
  - Icon from Heroicons (phone, play-circle, user for associate)

**Form Elements**:
- Input fields: Large (h-12), rounded borders, clear focus states
- Labels: Above inputs, small caps, medium weight
- Dropdowns: Match input styling, chevron indicator
- Buttons: Rounded corners (rounded-md), solid fills, medium height (h-12)

**Status & Feedback**:
- Real-time call status panel (distinct section below initiation)
- Status badges using pill shapes (rounded-full px-4 py-1.5)
- Event log: Simple list with timestamps, monospace font for technical data

**Icons**: Heroicons (outline style)
- phone-arrow-up-right (outbound call)
- language (language selection)
- play-circle (audio playback)
- user (live associate)
- exclamation-triangle (errors)

### Visual Hierarchy
- Primary action (Initiate Call): Most prominent, high contrast
- IVR flow diagram: Secondary focus, visual interest through structure
- Status information: Tertiary, subtle but accessible
- Clear visual separation between input, action, and result states

### Responsiveness
- Desktop (lg): Two-column IVR flow, side-by-side configuration
- Tablet (md): Maintained two-column with adjusted spacing
- Mobile: Full stack, priority to call initiation at top

### Special Considerations
- No animations (technical tool, distraction-free)
- Accessibility: High contrast ratios, clear focus indicators, ARIA labels on form elements
- Professional aesthetic: Clean, minimal, technically credible
- Monospace elements for phone numbers and technical logs

### Images
**Not applicable** - This is a technical utility application that doesn't benefit from hero imagery or decorative visuals. Focus remains on functional UI components and clear information architecture.