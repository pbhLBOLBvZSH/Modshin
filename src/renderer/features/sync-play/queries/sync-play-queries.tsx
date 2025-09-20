import { api } from '/@/renderer/api';
import { getServerById } from '/@/renderer/store';
import { QueueSong } from '/@/shared/types/domain-types';

// Basic wrappers for SyncPlay related calls. These can be integrated with react-query later.
const controllerArgs = (server: any) => ({ apiClientProps: { server } });

export const syncPlayApi = {
    list: (server: any) => api.controller.getSyncPlayList(controllerArgs(server)),
    join: (server: any, groupId: string) =>
        api.controller.postSyncPlayJoin({ ...controllerArgs(server), body: { GroupId: groupId } }),
    leave: (server: any) => api.controller.postSyncPlayLeave(controllerArgs(server)),
    pause: (server: any) => api.controller.postSyncPlayPause(controllerArgs(server)),
    unpause: (server: any) => api.controller.postSyncPlayUnpause(controllerArgs(server)),
};

export const joinSyncPlay = async (song: QueueSong) => {

    const serverId = song.serverId;
    const server = getServerById(serverId);

    if (!server) throw new Error('Server not found');

    // Placeholder: call list endpoint for future logic
    try {
    // Placeholder group id; UI will supply real id when selecting a group
    await syncPlayApi.join(server, '00000000-0000-4000-8000-000000000000');
    } catch {}
    // Future: use list & history to derive next song
    return null;
};
