import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { Box, IconButton, Tab, Tabs } from '@mui/material';
import { useEffect, useState } from 'react';
import { TransformComponent, TransformWrapper, useControls } from 'react-zoom-pan-pinch';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance, fade } from '../../utilities/theme/motion';
import { mapFloors } from './mapData';

export function MapPanel() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [floor, setFloor] = useState(1);
  const current = mapFloors.find((entry) => entry.floor === floor);

  // Warms the cache so switching floors doesn't wait on the network.
  useEffect(() => {
    mapFloors.forEach((entry) => {
      new Image().src = entry.image;
    });
  }, []);

  return (
    <Box sx={styles.root}>
      <Tabs
        value={floor}
        onChange={(event, value) => setFloor(value)}
        variant="scrollable"
        scrollButtons="auto"
        sx={styles.tabs}
      >
        {mapFloors.map((entry) => (
          <Tab key={entry.floor} value={entry.floor} label={entry.label} />
        ))}
      </Tabs>
      <Box sx={styles.map}>
        <TransformWrapper
          key={floor}
          minScale={1}
          maxScale={8}
          centerOnInit
          wheel={{ step: 0.15 }}
          doubleClick={{ mode: 'zoomIn' }}
        >
          <ZoomControls />
          <TransformComponent wrapperStyle={styles.wrapper} contentStyle={styles.content}>
            <Box
              key={floor}
              component="img"
              src={current.image}
              alt={`Map of ${current.label}`}
              fetchPriority="high"
              decoding="async"
              sx={styles.image}
            />
          </TransformComponent>
        </TransformWrapper>
      </Box>
    </Box>
  );
}

function ZoomControls() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { zoomIn, zoomOut, resetTransform } = useControls();

  return (
    <Box sx={styles.controls}>
      <IconButton aria-label="Zoom in" onClick={() => zoomIn()} sx={styles.control}>
        <AddIcon />
      </IconButton>
      <IconButton aria-label="Zoom out" onClick={() => zoomOut()} sx={styles.control}>
        <RemoveIcon />
      </IconButton>
      <IconButton aria-label="Reset zoom" onClick={() => resetTransform()} sx={styles.control}>
        <RestartAltIcon />
      </IconButton>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      ...entrance(theme, 1),
    },
    tabs: {
      'pl': 1,
      '& .MuiTab-root': {
        'minWidth': 0,
        'px': 2,
        'mx': 0.25,
        'transition': theme.transitions.create('color'),
        '&.Mui-selected': {
          backgroundImage: theme.tokens.gradients.tabs,
        },
        '&:hover:not(.Mui-selected)': {
          color: theme.palette.text.primary,
        },
      },
    },
    map: {
      position: 'relative',
      aspectRatio: '2235 / 1256', // The floor images' size
      overflow: 'hidden',
      bgcolor: theme.palette.background.paper,
      border: 1,
      borderColor: theme.palette.divider,
      borderRadius: 1,
      touchAction: 'none',
    },
    wrapper: {
      width: '100%',
      height: '100%',
    },
    content: {
      width: '100%',
      height: '100%',
    },
    image: {
      ...fade(theme),
      display: 'block',
      width: '100%',
      height: '100%',
      objectFit: 'contain',
      userSelect: 'none',
    },
    controls: {
      position: 'absolute',
      top: theme.spacing(1),
      right: theme.spacing(1),
      zIndex: 1,
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
    },
    control: {
      'transition': `background-color ${theme.tokens.motion.duration.short}ms`,
      'width': 44,
      'height': 44,
      'bgcolor': theme.palette.background.default,
      'border': 1,
      'borderColor': theme.palette.divider,
      '&:hover': {
        bgcolor: theme.palette.background.paper,
      },
    },
  };
}
