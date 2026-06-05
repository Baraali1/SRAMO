import mongoose from './mongo.js';
export declare const User: mongoose.Model<{
    name: string;
    email: string;
    password: string;
    watchlist: string[];
    playbackHistory: mongoose.Types.DocumentArray<{
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, mongoose.Types.Subdocument<mongoose.mongo.ObjectId, unknown, {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, {}, {}> & {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }>;
} & mongoose.DefaultTimestampProps, {}, {}, {
    id: string;
}, mongoose.Document<unknown, {}, {
    name: string;
    email: string;
    password: string;
    watchlist: string[];
    playbackHistory: mongoose.Types.DocumentArray<{
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, mongoose.Types.Subdocument<mongoose.mongo.ObjectId, unknown, {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, {}, {}> & {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }>;
} & mongoose.DefaultTimestampProps, {
    id: string;
}, {
    timestamps: true;
}> & Omit<{
    name: string;
    email: string;
    password: string;
    watchlist: string[];
    playbackHistory: mongoose.Types.DocumentArray<{
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, mongoose.Types.Subdocument<mongoose.mongo.ObjectId, unknown, {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, {}, {}> & {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }>;
} & mongoose.DefaultTimestampProps & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}, "id"> & {
    id: string;
}, mongoose.Schema<any, mongoose.Model<any, any, any, any, any, any, any>, {}, {}, {}, {}, {
    timestamps: true;
}, {
    name: string;
    email: string;
    password: string;
    watchlist: string[];
    playbackHistory: mongoose.Types.DocumentArray<{
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, mongoose.Types.Subdocument<mongoose.mongo.ObjectId, unknown, {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, {}, {}> & {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }>;
} & mongoose.DefaultTimestampProps, mongoose.Document<unknown, {}, {
    name: string;
    email: string;
    password: string;
    watchlist: string[];
    playbackHistory: mongoose.Types.DocumentArray<{
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, mongoose.Types.Subdocument<mongoose.mongo.ObjectId, unknown, {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, {}, {}> & {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }>;
} & mongoose.DefaultTimestampProps, {
    id: string;
}, Omit<mongoose.DefaultSchemaOptions, "timestamps"> & {
    timestamps: true;
}> & Omit<{
    name: string;
    email: string;
    password: string;
    watchlist: string[];
    playbackHistory: mongoose.Types.DocumentArray<{
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, mongoose.Types.Subdocument<mongoose.mongo.ObjectId, unknown, {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, {}, {}> & {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }>;
} & mongoose.DefaultTimestampProps & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}, "id"> & {
    id: string;
}, unknown, {
    name: string;
    email: string;
    password: string;
    watchlist: string[];
    playbackHistory: mongoose.Types.DocumentArray<{
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, mongoose.Types.Subdocument<mongoose.mongo.ObjectId, unknown, {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, {}, {}> & {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }>;
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}>, {
    name: string;
    email: string;
    password: string;
    watchlist: string[];
    playbackHistory: mongoose.Types.DocumentArray<{
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, mongoose.Types.Subdocument<mongoose.mongo.ObjectId, unknown, {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }, {}, {}> & {
        type: string;
        progress: number;
        duration: number;
        mediaId: string;
        title: string;
        posterPath: string;
        lastWatched: NativeDate;
    }>;
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}>;
//# sourceMappingURL=models.d.ts.map