import { createTheme } from '@mui/material/styles';

export const COLORS = {
  primary: '#4F46E5',
  navy: '#1E1B4B',
  navyDark: '#1E1B4B',
  bg: '#F5F6FB',
  card: '#FFFFFF',
  textMain: '#14142B',
  textSecondary: '#5A5E77',
  border: '#E4E7F1',
  success: '#22B573',
  warning: '#F59E0B',
  gold: '#F43F5E',
  goldSoft: '#FFE4E6',
  purple: '#818CF8',
  greeting: '#DC2626', // welcome / good-morning greetings on every portal
};

/* One palette per mode. Light: bright, white cards on a soft lavender page. Dark: layered blue-violet surfaces (never pure black),
   a lighter indigo accent so buttons and links keep their contrast, and borders that stay visible. */
export const TOKENS = {
  light: { bg: '#F5F6FB', paper: '#FFFFFF', raised: '#FFFFFF', sunken: '#EEF0F8', border: '#E4E7F1', borderStrong: '#C7CDE6', text: '#14142B', textSecondary: '#5A5E77', textDisabled: '#6A6F89',
    primary: '#4F46E5', primaryLight: '#818CF8', primaryDark: '#4338CA', link: '#4338CA', hover: 'rgba(79,70,229,.06)', selected: 'rgba(79,70,229,.12)', tint: 'rgba(79,70,229,.08)', tintStrong: 'rgba(79,70,229,.16)', shadow: '0 1px 2px rgba(30,27,75,.05), 0 6px 18px rgba(30,27,75,.05)', pop: '0 20px 48px rgba(30,27,75,.16)' },
  dark: { bg: '#0D0E1A', paper: '#161729', raised: '#1D1F36', sunken: '#111224', border: '#2A2C45', borderStrong: '#3B3E63', text: '#ECEDF8', textSecondary: '#A5A9C6', textDisabled: '#8A8EB0',
    primary: '#7276F4', primaryLight: '#A5A8FF', primaryDark: '#5558D9', link: '#A5A8FF', hover: 'rgba(165,168,255,.08)', selected: 'rgba(165,168,255,.16)', tint: 'rgba(129,140,248,.14)', tintStrong: 'rgba(129,140,248,.26)', shadow: 'none', pop: '0 20px 48px rgba(0,0,0,.5)' },
};

/* readable text colour for a brand colour that is used on a pale tint of itself (light: darker, dark: lighter) */
export const ink = (t, c) => (t.palette.mode === 'dark' ? `color-mix(in srgb, ${c} 55%, #fff)` : `color-mix(in srgb, ${c} 58%, #000)`);

export function buildTheme(mode = 'light') {
  const isDark = mode === 'dark';
  const T = TOKENS[isDark ? 'dark' : 'light'];
  return createTheme({
    palette: {
      mode,
      primary: { main: T.primary, light: T.primaryLight, dark: T.primaryDark, contrastText: isDark ? '#0D0E1A' : '#fff' }, /* dark mode: a lighter accent with dark text keeps both the buttons and the accent-coloured text above 4.5:1 */
      secondary: { main: COLORS.purple },
      success: { main: isDark ? '#34D399' : '#15803D' }, warning: { main: isDark ? '#FBBF24' : '#B45309' }, error: { main: isDark ? '#F87171' : '#DC2626' }, info: { main: isDark ? '#7DC3FF' : '#0B68B5' },
      background: { default: T.bg, paper: T.paper },
      text: { primary: T.text, secondary: T.textSecondary, disabled: T.textDisabled },
      divider: T.border,
      action: { hover: T.hover, selected: T.selected },
      tint: { soft: T.tint, strong: T.tintStrong, raised: T.raised, sunken: T.sunken, line: T.borderStrong, link: T.link },
    },
    typography: {
      fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
      h1: { fontWeight: 600 }, h2: { fontWeight: 600 }, h3: { fontWeight: 600 }, h4: { fontWeight: 600 }, h5: { fontWeight: 600 }, h6: { fontWeight: 600 },
      subtitle1: { fontWeight: 500 }, subtitle2: { fontWeight: 500 }, button: { fontWeight: 600 },
    },
    shape: { borderRadius: 8 },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 14,
            boxShadow: T.shadow,
            border: `1px solid ${T.border}`,
            backgroundImage: 'none',
          },
        },
      },
      /* The side menu and top bar are square: they are Paper under the hood, so keep the rounded card style off them */
      MuiDrawer: { styleOverrides: { paper: { borderRadius: 0 } } },
      MuiAppBar: { styleOverrides: { root: { borderRadius: 0 } } },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 500,
            borderRadius: 10,
            minHeight: 38,
            padding: '7px 16px',
            fontSize: 14,
            lineHeight: 1.4,
            whiteSpace: 'nowrap',
            boxShadow: 'none',
          },
          sizeSmall: { minHeight: 32, padding: '4px 12px', fontSize: 13 },
          sizeLarge: { minHeight: 46, padding: '10px 22px', fontSize: 15 },
          startIcon: { marginRight: 6 },
          endIcon: { marginLeft: 6 },
        },
      },
      /* Dropdown cards: every Select list, Menu and Autocomplete list */
      MuiPopover: {
        styleOverrides: {
          paper: {
            borderRadius: 14, marginTop: 6, border: `1px solid ${T.border}`, backgroundColor: T.raised,
            boxShadow: T.pop, backgroundImage: 'none',
          },
        },
      },
      MuiMenu: {
        defaultProps: { transitionDuration: 220 },
        styleOverrides: { list: { padding: 6 } },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            borderRadius: 8, fontSize: 14, minHeight: 38, margin: '1px 0', transition: 'background-color .15s, padding-left .2s, color .15s',
            '&:hover': { backgroundColor: T.hover, paddingLeft: 20, color: T.link },
            '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: T.selected, color: T.link, fontWeight: 500 },
          },
        },
      },
      MuiAutocomplete: {
        styleOverrides: {
          paper: { borderRadius: 14, boxShadow: T.pop, border: `1px solid ${T.border}`, backgroundColor: T.raised },
          option: { borderRadius: 8, margin: '1px 6px', fontSize: 14 },
        },
      },
      /* Dialogs (Reschedule, Create..., Edit... and the rest): rounded card with a violet-to-pink accent strip on top,
         a softly tinted header, roomy fields with a violet focus ring and a tinted footer with a gradient main button. */
      MuiDialog: {
        styleOverrides: {
          root: { '& .MuiBackdrop-root': { backgroundColor: isDark ? 'rgba(5,6,16,.66)' : 'rgba(30,27,75,.45)' } },
          paper: {
            borderRadius: 20, border: isDark ? `1px solid ${T.border}` : 'none', overflowX: 'hidden', backgroundColor: T.raised,
            boxShadow: isDark ? '0 32px 80px rgba(0,0,0,.55)' : '0 2px 6px rgba(19,17,58,.08), 0 32px 80px rgba(19,17,58,.32)',
            '&::before': { content: '""', position: 'absolute', top: 0, left: 0, right: 0, height: 4, zIndex: 1, background: 'linear-gradient(90deg, #4F46E5, #818CF8 50%, #EC4899)' },
          },
          container: { backdropFilter: 'none' }, // no background blur behind popups
        },
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: {
            fontWeight: 700, fontSize: 18.5, letterSpacing: '-.01em', padding: '24px 26px 16px',
            background: isDark ? 'linear-gradient(180deg, rgba(79,70,229,.14), transparent)' : 'linear-gradient(180deg, rgba(79,70,229,.07), rgba(79,70,229,0))',
          },
        },
      },
      MuiDialogContent: {
        styleOverrides: {
          /* MUI drops the top padding after a title, which clips the first field's label; keep room for it */
          root: { padding: '20px 26px', '.MuiDialogTitle-root + &': { paddingTop: 14 } },
          dividers: { borderColor: T.border, '.MuiDialogTitle-root + &': { paddingTop: 22 } },
        },
      },
      MuiDialogActions: {
        styleOverrides: {
          root: {
            padding: '14px 26px 20px', gap: 8, backgroundColor: T.sunken,
            '& .MuiButton-text': { color: T.textSecondary, paddingLeft: 18, paddingRight: 18, '&:hover': { backgroundColor: T.hover, color: T.link } },
            '& .MuiButton-containedPrimary': {
              background: isDark ? 'linear-gradient(135deg, #9B9FFB 0%, #7276F4 55%, #6266F0 100%)' : 'linear-gradient(135deg, #818CF8 0%, #4F46E5 50%, #4338CA 100%)', paddingLeft: 22, paddingRight: 22,
              boxShadow: '0 8px 18px rgba(79,70,229,.32)', transition: 'box-shadow .2s, transform .2s',
              '&:hover': { boxShadow: '0 12px 24px rgba(79,70,229,.42)', transform: 'translateY(-1px)' },
            },
          },
        },
      },
      /* Text fields everywhere: rounder, soft fill, violet hover and a focus ring */
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 12, backgroundColor: isDark ? T.sunken : '#FFFFFF', transition: 'box-shadow .2s, background-color .2s',
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: T.primaryLight },
            '&.Mui-focused': { backgroundColor: isDark ? T.sunken : '#fff', boxShadow: `0 0 0 4px ${isDark ? 'rgba(129,140,248,.2)' : 'rgba(79,70,229,.12)'}` },
          },
          notchedOutline: { borderColor: isDark ? T.borderStrong : '#C7D2FE' },
        },
      },
      MuiTooltip: {
        defaultProps: { arrow: true, enterDelay: 250 },
        styleOverrides: {
          tooltip: { backgroundColor: isDark ? '#2A2C45' : '#1E1B4B', color: isDark ? '#ECEDF8' : '#fff', border: isDark ? '1px solid #3B3E63' : 'none', fontSize: 12, fontWeight: 500, borderRadius: 8, padding: '6px 10px', boxShadow: isDark ? '0 8px 20px rgba(0,0,0,.45)' : '0 8px 20px rgba(30,27,75,.25)' },
          arrow: { color: isDark ? '#2A2C45' : '#1E1B4B' },
        },
      },
      MuiCardContent: { styleOverrides: { root: { padding: 16, '&:last-child': { paddingBottom: 16 } } } },
      MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 500, fontSize: 14, minHeight: 46 } } },
      /* tabs that do not fit the screen scroll sideways (with arrows on phones) instead of being cut off */
      MuiTabs: { defaultProps: { variant: 'scrollable', scrollButtons: 'auto', allowScrollButtonsMobile: true }, styleOverrides: { root: { minHeight: 46 } } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiIconButton: { styleOverrides: { sizeSmall: { padding: 6 } } },
      MuiButtonGroup: { defaultProps: { disableElevation: true } },
      MuiTableCell: { styleOverrides: { root: { padding: '11px 14px', lineHeight: 1.45, verticalAlign: 'middle', borderColor: isDark ? '#2A2C45' : '#E9ECF5' }, head: { fontWeight: 600, fontSize: 12, letterSpacing: '.04em', textTransform: 'uppercase', padding: '10px 14px' }, sizeSmall: { padding: '8px 12px' } } },
      MuiTableRow: { styleOverrides: { root: { '&:last-child > .MuiTableCell-root': { borderBottom: 0 } } } },
      MuiAlert: { styleOverrides: { root: { borderRadius: 12, alignItems: 'center' } } },
    },
  });
}
