import ClipWinnerIcon from '@mui/icons-material/TheatersOutlined';
import CreatorIcon from '@mui/icons-material/VerifiedOutlined';
import { Box } from '@mui/material';
import bonfireImage from '../../assets/bonfire.webp';
import towerHubImage from '../../assets/logo.webp';
import { useTheme } from '../../utilities/hooks/useTheme';

// A badge's icon, picked by the id the API names it by. A new badge is one entry here, with an
// `Icon` that takes `sx` and a `color` for icons drawn in one. One without an entry shows nothing.
const badgeIcons = {
  1: { Icon: TowerHubIcon },
  2: { Icon: CreatorIcon, color: 'primary' },
  3: { Icon: BonfireIcon },
  4: { Icon: ClipWinnerIcon, color: 'warning' },
};

// Props the Tooltip hands its child go on to the icon.
export function BadgeIcon({ id, sx, ...props }) {
  const theme = useTheme();
  const { Icon, color } = badgeIcons[id] ?? {};
  const styles = getStyles(theme, color);

  // MUI ignores an sx array inside another, so what a caller passes is spread in.
  return Icon && <Icon sx={[styles.icon, ...(Array.isArray(sx) ? sx : [sx])]} {...props} />;
}

function TowerHubIcon(props) {
  return <BadgeImage src={towerHubImage} {...props} />;
}

function BonfireIcon(props) {
  return <BadgeImage src={bonfireImage} {...props} />;
}

// A badge that's an image, not an icon, so it gets styles of its own.
function BadgeImage({ sx, ...props }) {
  const theme = useTheme();
  const styles = getImageStyles(theme);

  return (
    <Box
      component="img"
      alt=""
      sx={[...(Array.isArray(sx) ? sx : [sx]), styles.image]}
      {...props}
    />
  );
}

function getStyles(theme, color) {
  return {
    icon: {
      fontSize: '1.25em',
      // Sits on the baseline, dropped a little so the icon's centre meets the text's.
      verticalAlign: '-0.15em',
      color: color && theme.palette[color].main,
    },
  };
}

function getImageStyles() {
  return {
    // As tall as the other icons times --badge-image-scale, which a caller can set, as these narrow
    // images look small at their size. The width follows the image, so there's no empty space
    // beside it. The offset keeps its centre where the other icons' is.
    image: {
      height: 'calc(var(--badge-image-scale, 1.45) * 1em)',
      width: 'auto',
      py: '0.08em',
      boxSizing: 'border-box',
      verticalAlign: 'calc(0.35em - var(--badge-image-scale, 1.45) * 0.5em)',
    },
  };
}
