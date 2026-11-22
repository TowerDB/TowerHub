import FlagIcon from '@mui/icons-material/OutlinedFlag';
import { Button, IconButton } from '@mui/material';
import { useState } from 'react';
import { api } from '../../utilities/api/api';
import { hasReported, markReported } from '../../utilities/content/reports';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useToast } from '../../utilities/hooks/useToast';
import { ConfirmDialog } from '../dialogs/ConfirmDialog';

// `onReported` runs once the report is sent, after the dialog has started closing.
export function ReportButton({ target, id, noun, isCompact = false, onReported, sx }) {
  const styles = getStyles();
  const { user } = useCurrentUser();
  const showToast = useToast();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const isReported = isSent || hasReported(user, target, id);

  async function confirmReport() {
    let isReported = false;
    setIsSending(true);
    try {
      await api.reports.create(target, id);
      markReported(user, target, id);
      setIsSent(true);
      showToast(`Thanks. An admin will look at this ${noun}.`, 'success');
      isReported = true;
    }
    catch {
      // The failure is already shown, and the button stays for another try.
    }

    setIsSending(false);
    setIsConfirming(false);
    if (isReported) {
      onReported?.();
    }
  }

  return (
    <>
      {
        isReported
          ? null
          : isCompact
            ? (
                <IconButton
                  aria-label="Report"
                  size="small"
                  color="error"
                  onClick={() => setIsConfirming(true)}
                  sx={sx}
                >
                  <FlagIcon fontSize="small" />
                </IconButton>
              )
            : (
                <Button
                  color="error"
                  startIcon={<FlagIcon />}
                  onClick={() => setIsConfirming(true)}
                  sx={[styles.root, sx]}
                >
                  Report
                </Button>
              )
      }
      {/* Outside the condition, so it closes with its fade once the button has gone. */}
      <ConfirmDialog
        open={isConfirming}
        title={`Report ${noun}`}
        message={`Report this ${noun} to TowerHub's admins?`}
        confirmLabel="Report"
        isLoading={isSending}
        onConfirm={confirmReport}
        onCancel={() => setIsConfirming(false)}
      />
    </>
  );
}

function getStyles() {
  return {
    root: {
      px: 2,
    },
  };
}
