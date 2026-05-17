import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import {
  ThemeProvider, createTheme, Box, Drawer, AppBar, Toolbar, Typography,
  List, ListItem, ListItemIcon, ListItemText, ListItemButton, IconButton,
  CssBaseline, Divider, Avatar, Chip, useMediaQuery, Tooltip
} from '@mui/material';
import {
  Upload, TableChart, School, Assessment, Menu as MenuIcon,
  Close, Settings, ChevronLeft, ChevronRight
} from '@mui/icons-material';

import ImportPage from './pages/ImportPage';
import ConcentradoPage from './pages/ConcentradoPage';
import BoletasPage from './pages/BoletasPage';
import BoletaDetailPage from './pages/BoletaDetailPage';
import EstadisticasPage from './pages/EstadisticasPage';
import ConfigPage from './pages/ConfigPage';
import JosefaLogo from './assets/JOOSEFA.png';

const theme = createTheme({
  palette: {
    primary: { main: '#1a3a5c', light: '#2d5f8a', dark: '#0d2035', contrastText: '#fff' },
    secondary: { main: '#c8a84b', light: '#d4bb76', dark: '#a88932' },
    background: { default: '#f0f4f8', paper: '#ffffff' },
    success: { main: '#2e7d32' },
    warning: { main: '#ed6c02' },
    error: { main: '#c62828' },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: { fontWeight: 700 }, h5: { fontWeight: 600 }, h6: { fontWeight: 600 },
  },
  components: {
    MuiCard: { styleOverrides: { root: { borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' } } },
    MuiButton: { styleOverrides: { root: { borderRadius: 8, textTransform: 'none', fontWeight: 600 } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 6 } } },
    MuiTableHead: { styleOverrides: { root: { '& .MuiTableCell-root': { fontWeight: 700, backgroundColor: '#1a3a5c', color: '#fff' } } } },
    MuiDrawer: { styleOverrides: { paper: { borderRight: 'none', boxShadow: '4px 0 16px rgba(0,0,0,0.15)' } } },
  },
  shape: { borderRadius: 10 },
});

const DRAWER_WIDTH = 300;
const DRAWER_MINI = 64;

const navItems = [
  { label: 'Importar Calificaciones', icon: <Upload />, path: '/import' },
  { label: 'Concentrado', icon: <TableChart />, path: '/concentrado' },
  { label: 'Boletas', icon: <School />, path: '/boletas' },
  { label: 'Estadísticas', icon: <Assessment />, path: '/estadisticas' },
  { label: 'Configuración', icon: <Settings />, path: '/config' },
];

function Sidebar({ open, onClose, collapsed, onToggle, mobile }) {
  const location = useLocation();

  const content = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#1a3a5c' }}>

{/* Header */}
<Box sx={{
  minHeight: collapsed && !mobile ? 64 : 150,
  px: collapsed && !mobile ? 0 : 2,
  py: collapsed && !mobile ? 0 : 2,
  display: 'flex',
  alignItems: 'center',
  justifyContent: collapsed && !mobile ? 'center' : 'center',
  position: 'relative',
}}>
  {collapsed && !mobile ? (
    <IconButton
      onClick={onToggle}
      size="small"
      sx={{
        width: 42,
        height: 42,
        borderRadius: 2,
        color: '#fff',
        bgcolor: 'transparent',
        position: 'relative',
        overflow: 'hidden',
        '& .sidebar-logo-mini': {
          width: 34,
          height: 34,
          objectFit: 'contain',
          opacity: 1,
          transform: 'scale(1)',
          transition: 'all 180ms ease',
        },
        '& .toggle-icon': {
          position: 'absolute',
          opacity: 0,
          transform: 'scale(0.65)',
          transition: 'all 180ms ease',
        },
        '&:hover': {
          bgcolor: 'rgba(255,255,255,0.1)',
        },
        '&:hover .sidebar-logo-mini': {
          opacity: 0,
          transform: 'scale(0.65)',
        },
        '&:hover .toggle-icon': {
          opacity: 1,
          transform: 'scale(1)',
        },
      }}
    >
      <Box
        component="img"
        src={JosefaLogo}
        alt="Colegio Josefa Ortiz"
        className="sidebar-logo-mini"
      />
      <ChevronRight className="toggle-icon" fontSize="small" />
    </IconButton>
  ) : (
    <>
      <Box sx={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
      }}>
        <Box
          component="img"
          src={JosefaLogo}
          alt="Colegio Josefa Ortiz"
          sx={{
            width: 58,
            height: 58,
            objectFit: 'contain',
            mb: 1,
          }}
        />

        <Typography
          variant="subtitle2"
          sx={{
            color: '#fff',
            fontWeight: 800,
            lineHeight: 1.15,
            maxWidth: 230,
          }}
        >
          Colegio Josefa Ortiz De Domínguez
        </Typography>

        <Typography
          variant="caption"
          sx={{
            color: 'rgba(255,255,255,0.62)',
            mt: 0.4,
          }}
        >
          Sistema Escolar
        </Typography>
      </Box>

      {!mobile && (
        <Tooltip title="Colapsar menú" placement="right">
          <IconButton
            onClick={onToggle}
            size="small"
            sx={{
              position: 'absolute',
              right: 12,
              top: 18,
              width: 30,
              height: 30,
              borderRadius: 2,
              color: 'rgba(255,255,255,0.65)',
              bgcolor: 'rgba(255,255,255,0.08)',
              '&:hover': {
                bgcolor: 'rgba(255,255,255,0.16)',
                color: '#fff',
              },
            }}
          >
            <ChevronLeft fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {mobile && (
        <IconButton onClick={onClose} sx={{ position: 'absolute', right: 12, top: 18, color: '#fff' }} size="small">
          <Close fontSize="small" />
        </IconButton>
      )}
    </>
  )}
</Box>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

      {/* Nav */}
      <List sx={{ flex: 1, px: collapsed && !mobile ? 0.5 : 1, py: 1 }}>
        {navItems.map(item => {
          const active = location.pathname.startsWith(item.path);
          const btn = (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={Link} to={item.path}
                onClick={mobile ? onClose : undefined}
                sx={{
                  borderRadius: 2,
                  color: active ? '#1a3a5c' : 'rgba(255,255,255,0.75)',
                  bgcolor: active ? '#c8a84b' : 'transparent',
                  '&:hover': { bgcolor: active ? '#d4bb76' : 'rgba(255,255,255,0.08)' },
                  py: 1,
                  justifyContent: collapsed && !mobile ? 'center' : 'flex-start',
                  px: collapsed && !mobile ? 0 : 2,
                  minWidth: 0,
                }}
              >
                <ListItemIcon sx={{ color: 'inherit', minWidth: collapsed && !mobile ? 0 : 36, justifyContent: 'center' }}>
                  {React.cloneElement(item.icon, { fontSize: 'small' })}
                </ListItemIcon>
                {(!collapsed || mobile) && (
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: '0.85rem', fontWeight: active ? 700 : 400, whiteSpace: 'nowrap' }}
                  />
                )}
              </ListItemButton>
            </ListItem>
          );
          return collapsed && !mobile
            ? <Tooltip key={item.path} title={item.label} placement="right"><span>{btn}</span></Tooltip>
            : btn;
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

      {/* Ciclo chip */}
      {(!collapsed || mobile) && (
        <Box sx={{ px: 2, py: 1.5 }}>
          <Chip label="Ciclo 2025-2026" size="small"
            sx={{ bgcolor: 'rgba(200,168,75,0.2)', color: '#c8a84b', fontWeight: 600, width: '100%' }} />
        </Box>
      )}


    </Box>
  );

  if (mobile) {
    return (
      <Drawer variant="temporary" open={open} onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}>
        {content}
      </Drawer>
    );
  }

  return (
    <Drawer variant="permanent"
      sx={{
        width: collapsed ? DRAWER_MINI : DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: collapsed ? DRAWER_MINI : DRAWER_WIDTH,
          position: 'fixed', top: 0, height: '100vh',
          overflowX: 'hidden',
          transition: theme.transitions.create('width', { easing: theme.transitions.easing.sharp, duration: 200 }),
        },
        transition: theme.transitions.create('width', { easing: theme.transitions.easing.sharp, duration: 200 }),
      }}>
      {content}
    </Drawer>
  );
}

function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const sidebarWidth = isMobile ? 0 : (collapsed ? DRAWER_MINI : DRAWER_WIDTH);
  const currentNav = navItems.find(n => location.pathname.startsWith(n.path));

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggle={() => setCollapsed(p => !p)}
        mobile={isMobile}
      />

{/* Main area — pegado a la sidebar, sin hueco */}
<Box sx={{
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
}}>
        {/* AppBar solo en mobile */}
        {isMobile && (
          <AppBar position="sticky" elevation={0}
            sx={{ bgcolor: '#1a3a5c', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <Toolbar sx={{ gap: 1 }}>
              <IconButton onClick={() => setMobileOpen(true)} edge="start" sx={{ color: '#fff' }}>
                <MenuIcon />
              </IconButton>
              <Typography variant="h6" sx={{ color: '#fff', fontWeight: 600 }}>
                {currentNav?.label || 'Sistema Escolar'}
              </Typography>
            </Toolbar>
          </AppBar>
        )}

{/* Contenido */}
<Box sx={{ flex: 1, bgcolor: '#f0f4f8', py: { xs: 2, md: 4 }, px: { xs: 2, md: 4 }, overflow: 'auto' }}>
  <Box sx={{ width: '100%' }}>
            <Routes>
              <Route path="/" element={<Navigate to="/concentrado" replace />} />
              <Route path="/import" element={<ImportPage />} />
              <Route path="/concentrado" element={<ConcentradoPage />} />
              <Route path="/boletas" element={<BoletasPage />} />
              <Route path="/boletas/:id" element={<BoletaDetailPage />} />
              <Route path="/estadisticas" element={<EstadisticasPage />} />
              <Route path="/config" element={<ConfigPage />} />
            </Routes>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    </ThemeProvider>
  );
}
