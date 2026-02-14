import React, { useState } from 'react';
import { LandingPage } from './LandingPage';
import { MainInterface } from './MainInterface';
import { UserSession } from './types';

export const App = () => {
    const [user, setUser] = useState<UserSession | null>(null);

    if (!user) {
        return <LandingPage onLogin={(session) => setUser(session)} />;
    }

    return <MainInterface userId={user.id} username={user.username} provider={user.provider} savedAvatarUrl={user.avatarUrl || ''} />;
};
