import { Button, Divider, Stack, Text } from '@mantine/core';
import { openModal } from '@mantine/modals';
import { QueryClient } from '@tanstack/react-query';
import { api } from '/@/renderer/api';
import { useAuthStore } from '/@/renderer/store';
import { queryKeys } from '/@/renderer/api/query-keys';
// Temporary local types until consolidated in shared types
type SyncPlayGroup = {
    GroupId: string;
    GroupName: string;
    Participants: string[];
    LastUpdatedAt?: string;
    State?: string;
};
type SyncPlayList = SyncPlayGroup[];
import i18n from '/@/i18n/i18n';

interface SyncPlayModalProps {
    syncPlayList: SyncPlayList;
}

const SyncPlayModal = ({ syncPlayList }: SyncPlayModalProps) => {
    function joinGroup(_item: SyncPlayGroup) {}
    function createGroup() {}
    return (
        <Stack gap="sm">
            {syncPlayList.map((item: SyncPlayGroup, index: number) => (
                <div key={item.GroupId ?? index}>
                    <Button
                        fullWidth
                        size="md"
                        variant="light"
                        onClick={() => joinGroup(item)}
                    >
                        <div style={{ fontSize: '16px', fontWeight: 600, textAlign: 'left' }}>
                            {item.GroupName}
                        </div>
                        <div>{item.Participants.join(', ')}</div>
                    </Button>
                    <Divider />
                </div>
            ))}
            <Button
                fullWidth
                size="md"
                variant="outline"
                onClick={() => createGroup()}
            >
                <div style={{ fontSize: '16px', fontWeight: 600, textAlign: 'left' }}>
                    Create new group
                </div>
            </Button>
            <Text size="xs" c="dimmed">Sync Play prototype – join or create a group.</Text>
        </Stack>
    );
};

export const openSyncPlayModal = async (props: { queryClient: QueryClient }) => {
    const server = useAuthStore.getState().currentServer;

    const syncPlayData = await props.queryClient.fetchQuery({
        queryFn: ({ signal }) =>
            api.controller.getSyncPlayList({
                apiClientProps: {
                    server,
                    signal,
                },
            }),
        queryKey: [queryKeys.syncPlayList],
    });

    openModal({
        children: <SyncPlayModal syncPlayList={syncPlayData[0]} />,
        size: 'sm',
        title: i18n.t('player.syncPlay', { postProcess: 'sentenceCase' }) as string,
    });
};
