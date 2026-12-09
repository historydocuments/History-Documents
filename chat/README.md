# Community chat setup

The chat is embedded in `games/index.html` and uses Firebase Authentication and Realtime Database, so it can share messages across Netlify and GitHub Pages. Each host must be listed as an authorized domain in Firebase Authentication.

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com/) and add a Web app.
2. In **Authentication > Sign-in method**, enable **Anonymous** and **Email/Password**.
3. In **Realtime Database**, create a database and copy its URL (for example, `https://your-project-default-rtdb.firebaseio.com`).
4. Copy the web app's `apiKey`, `authDomain`, `projectId`, and `appId`, plus the database URL, into [`chat-config.js`](chat-config.js).
5. In **Authentication > Settings > Authorized domains**, add the Netlify hostname and the GitHub Pages hostname that will serve the site.
6. In **Realtime Database > Rules**, replace the rules with the following and click **Publish**. The username reservation, private profile, admin check, announcement, site controls, chat bans and moderation, game suggestions and suggestion bans, multiplayer rooms, room chat, and message write rules must all be live in the same database used by `chat-config.js`:

```json
{
  "rules": {
    "usernames": {
      ".read": "auth != null && root.child('admins').child(auth.uid).val() === true",
      "$username": {
        ".read": "auth != null",
        ".write": "auth != null && newData.isString() && newData.val() === auth.uid && (!data.exists() || data.val() === auth.uid)",
        ".validate": "newData.isString() && newData.val() === auth.uid"
      }
    },
    "profiles": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid",
        ".validate": "newData.hasChildren(['name', 'nameKey'])",
        "name": {
          ".validate": "newData.isString() && newData.val().length >= 3 && newData.val().length <= 20 && newData.val().toLowerCase() === newData.parent().child('nameKey').val()"
        },
        "nameKey": {
          ".validate": "newData.isString() && newData.val().matches(/^[a-z0-9_]{3,20}$/) && root.child('usernames').child(newData.val()).val() === auth.uid"
        },
        "$other": {
          ".validate": false
        }
      }
    },
    "admins": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": false,
        ".validate": "newData.isBoolean()"
      }
    },
    "announcement": {
      ".read": "auth != null",
      ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
      ".validate": "newData.hasChildren(['uid', 'text', 'createdAt'])",
      "uid": {
        ".validate": "newData.isString() && newData.val() === auth.uid"
      },
      "text": {
        ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 240"
      },
      "createdAt": {
        ".validate": "newData.isNumber() && newData.val() <= now && newData.val() > now - 60000"
      },
      "$other": {
        ".validate": false
      }
    },
    "siteControl": {
      ".read": "auth != null",
      ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
      "defaults": {
        ".validate": "newData.hasChildren(['theme', 'accent'])",
        "theme": {
          ".validate": "newData.isString() && newData.val().matches(/^(emerald|ocean|ember)$/)"
        },
        "accent": {
          ".validate": "newData.isString() && newData.val().matches(/^(theme|mint|blue|coral|gold|aqua)$/)"
        },
        "$other": {
          ".validate": false
        }
      },
      "theme": {
        ".validate": "newData.isString() && newData.val().matches(/^(local|emerald|ocean|ember)$/)"
      },
      "accent": {
        ".validate": "newData.isString() && newData.val().matches(/^(theme|mint|blue|coral|gold|aqua)$/)"
      },
      "partyMode": {
        ".validate": "newData.isBoolean()"
      },
      "webFilterViolation": {
        ".validate": "newData.isBoolean()"
      },
      "refreshToken": {
        ".validate": "newData.isString() && newData.val().matches(/^[0-9]+-[a-z0-9]+$/)"
      },
      "forcedGame": {
        ".validate": "newData.hasChildren(['folder', 'token', 'sentAt']) && newData.child('folder').isString() && newData.child('folder').val().matches(/^[a-z0-9_-]+$/) && newData.child('token').isString() && newData.child('token').val().matches(/^[0-9]+-[a-z0-9]+$/) && newData.child('sentAt').isNumber()",
        "folder": {
          ".validate": "newData.isString() && newData.val().matches(/^[a-z0-9_-]+$/)"
        },
        "token": {
          ".validate": "newData.isString() && newData.val().matches(/^[0-9]+-[a-z0-9]+$/)"
        },
        "sentAt": {
          ".validate": "newData.isNumber()"
        },
        "$other": {
          ".validate": false
        }
      },
      "accessGate": {
        ".validate": "newData.hasChildren(['salt', 'hash', 'iterations']) && newData.child('salt').isString() && newData.child('salt').val().matches(/^[0-9a-f]{32}$/) && newData.child('hash').isString() && newData.child('hash').val().matches(/^[0-9a-f]{64}$/) && newData.child('iterations').isNumber() && newData.child('iterations').val() === 210000",
        "salt": {
          ".validate": "newData.isString() && newData.val().matches(/^[0-9a-f]{32}$/)"
        },
        "hash": {
          ".validate": "newData.isString() && newData.val().matches(/^[0-9a-f]{64}$/)"
        },
        "iterations": {
          ".validate": "newData.isNumber() && newData.val() === 210000"
        },
        "$other": {
          ".validate": false
        }
      },
      "$other": {
        ".validate": false
      }
    },
    "chatBans": {
      ".read": "auth != null",
      ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
      "users": {
        "$uid": {
          ".validate": "newData.isBoolean()"
        }
      },
      "names": {
        "$nameKey": {
          ".validate": "$nameKey.matches(/^[a-z0-9_]{3,20}$/) && newData.isBoolean()"
        }
      },
      "$other": {
        ".validate": false
      }
    },
    "classroomRooms": {
      ".read": "auth != null && query.orderByChild == 'isPrivate' && query.equalTo == false",
      ".indexOn": ["isPrivate", "lastActiveAt"],
      "$roomCode": {
        ".read": "auth != null",
        ".write": "auth != null && ((!data.exists() && newData.child('players/x').val() === auth.uid) || (data.exists() && (data.child('players/x').val() === auth.uid || data.child('players/o').val() === auth.uid || (data.child('status').val() === 'waiting' && data.child('players/o').val() === null && newData.child('players/o').val() === auth.uid && newData.child('players/x').val() === data.child('players/x').val()))))",
        ".validate": "newData.hasChildren(['players', 'names', 'board', 'turn', 'status', 'createdAt', 'game', 'isPrivate', 'hostUid']) && newData.child('players/x').isString() && (newData.child('players/o').val() === null || newData.child('players/o').isString()) && newData.child('board').hasChildren(['0', '1', '2', '3', '4', '5', '6', '7', '8']) && newData.child('game').val().matches(/^(tic-tac-toe|chess)$/) && (newData.child('game').val() !== 'chess' || (newData.child('fen').isString() && newData.child('pgn').isString())) && newData.child('isPrivate').isBoolean() && newData.child('hostUid').isString() && newData.child('turn').val().matches(/^(x|o)$/) && newData.child('status').val().matches(/^(waiting|playing|won|draw)$/) && (newData.child('winner').val() === null || newData.child('winner').val().matches(/^(x|o)$/)) && newData.child('createdAt').isNumber()",
        "players": {
          "x": {
            ".validate": "newData.isString() && ((!data.exists() && newData.val() === auth.uid) || newData.val() === data.val())"
          },
          "o": {
            ".validate": "newData.val() === null || (newData.isString() && ((!data.exists() && newData.val() === auth.uid) || newData.val() === data.val()))"
          }
        },
        "names": {
          "x": {
            ".validate": "newData.isString() && newData.val().length <= 20"
          },
          "o": {
            ".validate": "newData.val() === null || (newData.isString() && newData.val().length <= 20)"
          }
        },
        "board": {
          "$index": {
            ".validate": "$index.matches(/^[0-8]$/) && newData.isString() && (newData.parent().parent().child('game').val() === 'chess' ? newData.val() === '' : newData.val().matches(/^(x|o)?$/))"
          }
        },
        "game": {
          ".validate": "newData.isString() && newData.val().matches(/^(tic-tac-toe|chess)$/)"
        },
        "isPrivate": {
          ".validate": "newData.isBoolean()"
        },
        "hostUid": {
          ".validate": "newData.isString() && newData.val() === newData.parent().child('players/x').val()"
        },
        "fen": {
          ".validate": "newData.val() === null || (newData.isString() && newData.val().length <= 100)"
        },
        "pgn": {
          ".validate": "newData.val() === null || (newData.isString() && newData.val().length <= 20000)"
        },
        "turn": {
          ".validate": "newData.isString() && newData.val().matches(/^(x|o)$/)"
        },
        "status": {
          ".validate": "newData.isString() && newData.val().matches(/^(waiting|playing|won|draw)$/)"
        },
        "winner": {
          ".validate": "newData.val() === null || (newData.isString() && newData.val().matches(/^(x|o)$/))"
        },
        "createdAt": {
          ".validate": "newData.isNumber()"
        },
        "lastActiveAt": {
          ".validate": "newData.isNumber() && newData.val() <= now + 60000"
        },
        "presence": {
          "$uid": {
            ".validate": "newData.isBoolean()"
          }
        },
        "$other": {
          ".validate": false
        }
      }
    },
    "wikipediaSpeedrunRooms": {
      "$roomCode": {
        ".read": "auth != null",
        ".write": "auth != null && ((!data.exists() && newData.child('players/x').val() === auth.uid) || (data.exists() && (data.child('players/x').val() === auth.uid || data.child('players/o').val() === auth.uid || (data.child('status').val() === 'waiting' && data.child('players/o').val() === null && newData.child('players/o').val() === auth.uid && newData.child('players/x').val() === data.child('players/x').val()))))",
        ".validate": "$roomCode.matches(/^[A-HJ-NP-Z2-9]{6}$/) && newData.hasChildren(['players', 'names', 'source', 'target', 'status', 'createdAt', 'updatedAt', 'progress']) && newData.child('players/x').isString() && (newData.child('players/o').val() === null || newData.child('players/o').isString()) && newData.child('source').isString() && newData.child('target').isString() && newData.child('status').val().matches(/^(waiting|playing|won)$/) && (newData.child('winner').val() === null || newData.child('winner').val().matches(/^(x|o)$/)) && (newData.child('startedAt').val() === null || newData.child('startedAt').isNumber()) && newData.child('createdAt').isNumber() && newData.child('updatedAt').isNumber() && newData.child('progress/x').hasChildren(['page', 'clicks'])",
        "players": {
          "x": {
            ".validate": "newData.isString() && ((!data.exists() && newData.val() === auth.uid) || newData.val() === data.val())"
          },
          "o": {
            ".validate": "newData.val() === null || (newData.isString() && ((!data.exists() && newData.val() === auth.uid) || newData.val() === data.val()))"
          }
        },
        "names": {
          "x": {
            ".validate": "newData.isString() && newData.val().length <= 20"
          },
          "o": {
            ".validate": "newData.val() === null || (newData.isString() && newData.val().length <= 20)"
          }
        },
        "source": {
          ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 120"
        },
        "target": {
          ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 120"
        },
        "status": {
          ".validate": "newData.isString() && newData.val().matches(/^(waiting|playing|won)$/)"
        },
        "winner": {
          ".validate": "newData.val() === null || newData.val().matches(/^(x|o)$/)"
        },
        "startedAt": {
          ".validate": "newData.val() === null || newData.isNumber()"
        },
        "createdAt": {
          ".validate": "newData.isNumber()"
        },
        "updatedAt": {
          ".validate": "newData.isNumber() && newData.val() <= now"
        },
        "presence": {
          "$uid": {
            ".validate": "newData.isBoolean()"
          }
        },
        "progress": {
          "x": {
            ".validate": "newData.hasChildren(['page', 'clicks'])",
            "page": {
              ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 120"
            },
            "clicks": {
              ".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() <= 10000"
            },
            "finishedAt": {
              ".validate": "newData.val() === null || newData.isNumber()"
            },
            "$other": {
              ".validate": false
            }
          },
          "o": {
            ".validate": "newData.val() === null || newData.hasChildren(['page', 'clicks'])",
            "page": {
              ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 120"
            },
            "clicks": {
              ".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() <= 10000"
            },
            "finishedAt": {
              ".validate": "newData.val() === null || newData.isNumber()"
            },
            "$other": {
              ".validate": false
            }
          },
          "$other": {
            ".validate": false
          }
        },
        "$other": {
          ".validate": false
        }
      }
    },
    "classroomRoomChats": {
      "$roomCode": {
        ".read": "auth != null && (root.child('classroomRooms').child($roomCode).child('players/x').val() === auth.uid || root.child('classroomRooms').child($roomCode).child('players/o').val() === auth.uid)",
        "$messageId": {
          ".write": "auth != null && !data.exists() && (root.child('classroomRooms').child($roomCode).child('players/x').val() === auth.uid || root.child('classroomRooms').child($roomCode).child('players/o').val() === auth.uid)",
          ".validate": "newData.hasChildren(['uid', 'name', 'text', 'createdAt']) && newData.child('uid').val() === auth.uid && newData.child('name').isString() && newData.child('name').val().length > 0 && newData.child('name').val().length <= 20 && newData.child('text').isString() && newData.child('text').val().length > 0 && newData.child('text').val().length <= 300 && newData.child('createdAt').isNumber()",
          "$other": {
            ".validate": false
          }
        }
      }
    },
    "gameSuggestions": {
      ".read": "auth != null && root.child('admins').child(auth.uid).val() === true",
      ".indexOn": ["createdAt"],
      "$suggestionId": {
        ".write": "auth != null && root.child('gameSuggestionBans').child(auth.uid).val() !== true && (root.child('admins').child(auth.uid).val() === true || (!data.exists() && newData.child('submitterUid').val() === auth.uid && newData.child('status').val() === 'pending'))",
        ".validate": "newData.hasChildren(['submitterUid', 'submitterName', 'title', 'status', 'createdAt', 'updatedAt'])",
        "submitterUid": {
          ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 128"
        },
        "submitterName": {
          ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 20"
        },
        "title": {
          ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 80"
        },
        "url": {
          ".validate": "newData.isString() && newData.val().length <= 2048"
        },
        "details": {
          ".validate": "newData.isString() && newData.val().length <= 500"
        },
        "status": {
          ".validate": "newData.isString() && newData.val().matches(/^(pending|wip|done|rejected)$/)"
        },
        "createdAt": {
          ".validate": "newData.isNumber()"
        },
        "updatedAt": {
          ".validate": "newData.isNumber() && newData.val() <= now + 60000"
        },
        "$other": {
          ".validate": false
        }
      }
    },
    "gameSuggestionBans": {
      "$uid": {
        ".read": "auth != null && (auth.uid === $uid || root.child('admins').child(auth.uid).val() === true)",
        ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
        ".validate": "newData.isBoolean()"
      }
    },
    "gameSuggestionNotifications": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
        "$suggestionId": {
          ".validate": "newData.hasChildren(['suggestionId', 'title', 'status', 'updatedAt', 'revision'])",
          "suggestionId": {
            ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 128"
          },
          "title": {
            ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 80"
          },
          "status": {
            ".validate": "newData.isString() && newData.val().matches(/^(pending|wip|done|rejected)$/)"
          },
          "updatedAt": {
            ".validate": "newData.isNumber()"
          },
          "revision": {
            ".validate": "newData.isString() && newData.val().matches(/^[0-9]+-[a-z0-9]+$/)"
          },
          "$other": {
            ".validate": false
          }
        }
      }
    },
    "gameSuggestionNotificationReads": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        "$suggestionId": {
          ".write": "auth != null && ((auth.uid === $uid && newData.isString() && root.child('gameSuggestionNotifications').child($uid).child($suggestionId).child('revision').val() === newData.val()) || (root.child('admins').child(auth.uid).val() === true && !newData.exists()))",
          ".validate": "newData.isString() && root.child('gameSuggestionNotifications').child($uid).child($suggestionId).child('revision').val() === newData.val()"
        }
      }
    },
    "messages": {
      ".read": "auth != null",
      "$messageId": {
        ".write": "auth != null && ((data.exists() && !newData.exists() && root.child('admins').child(auth.uid).val() === true) || (!data.exists() && newData.child('uid').val() === auth.uid && root.child('usernames').child(newData.child('nameKey').val()).val() === auth.uid && root.child('chatBans/users').child(auth.uid).val() != true && root.child('chatBans/names').child(newData.child('nameKey').val()).val() != true))",
        ".validate": "newData.hasChildren(['uid', 'name', 'nameKey', 'text', 'createdAt'])",
        "uid": {
          ".validate": "newData.isString() && newData.val() === auth.uid"
        },
        "name": {
          ".validate": "newData.isString() && newData.val().length >= 3 && newData.val().length <= 20 && newData.val().toLowerCase() === newData.parent().child('nameKey').val()"
        },
        "nameKey": {
          ".validate": "newData.isString() && newData.val().matches(/^[a-z0-9_]{3,20}$/) && root.child('usernames').child(newData.val()).val() === auth.uid"
        },
        "text": {
          ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 500"
        },
        "createdAt": {
          ".validate": "newData.isNumber() && newData.val() <= now && newData.val() > now - 60000"
        },
        "$other": {
          ".validate": false
        }
      }
    }
  }
}
```

7. Create or log into the account that should have admin access. In **Authentication > Users**, copy its UID. In **Realtime Database > Data**, add `admins/<uid>` with the Boolean value `true` (for example, `admins/abc123: true`). Only grant this to trusted accounts. The database rules prevent changes to admin access from the website; manage this allowlist in the Firebase console.

The admin control room's **Operations** tab can set or remove a shared site passcode. Publish the rules above for `siteControl/accessGate` before setting it. After a visitor enters the passcode, the salted PBKDF2 hash used to verify it is saved in browser storage and shared across the home page, arcade hub, and Multiplayer Board Games page on that browser. This is only a casual browser-side deterrent: GitHub Pages publishes all static files directly, and the Firebase client-readable hash can be guessed offline. It does not prevent direct access to the other game URLs, so don't use it to protect sensitive content. If the passcode is forgotten, an admin can remove `siteControl/accessGate` in the Firebase console.

The **Web filter interstitial** control in the same tab sets `siteControl/webFilterViolation`. The shared passcode prompt is held until the interstitial is dismissed with `=`. On the home page, the initial static notice is dismissed first; if the Firebase-controlled interstitial is enabled, it then appears before the passcode prompt. This is a site-wide display effect, not a network security filter or an access-control mechanism.

The **Multiplayer Board Games** page supports Tic-Tac-Toe and chess, a live room chat, and a public list of waiting rooms. Realtime Database rules must include `classroomRooms` and `classroomRoomChats` as shown above; publish the complete rules before creating or joining rooms. If room chat reports `PERMISSION_DENIED`, confirm the latest rules were published to the same database URL shown in `chat-config.js`; the page displays the underlying Firebase error and identifies whether the current tab is listed as a room player. The lobby queries only `classroomRooms` records whose `isPrivate` value is `false`, and the rules require that exact query so private-room records are not listed. Waiting rooms are shown; rooms already in play are omitted. Private rooms can only be joined by someone with their invite code or link (the code is an unlisted invite, not a security boundary). A logged-in account's saved profile name is used as the default player name; each browser tab still uses its own session-scoped Firebase identity, so opening the same room in another tab counts as the second player. The room chat is readable and writable only by the room's two player UIDs. The page registers connected players in the room's `presence` data and updates `lastActiveAt` when someone joins, makes a move, or sends a chat message. Scheduled cleanup closes empty rooms and rooms with no activity for ten minutes. Deploy the cleanup function described below for abandoned rooms to be removed automatically. The page uses the open-source [chess.js](https://github.com/jhlywa/chess.js) library for legal chess moves, with castling, en passant, promotion, check, checkmate, and draws including repetition. Room members can write the room state; this lightweight feature is not intended for sensitive or competitive games.

The **Wikipedia Speedruns** page in `games/wikipedia-speedruns` is a static, solo speedrun hosted on GitHub Pages. Players navigate between English Wikipedia articles in the built-in reader; route times and the personal best for each route are saved in that browser only. The **Allow Ctrl+F / Cmd+F** setting lets the browser's Find tool search article text and links during a run. This static version does not use Firebase, accounts, shared rooms, multiplayer, or server-backed leaderboards.

### Deploy multiplayer room cleanup

Classroom and legacy Wikipedia speedrun room cleanup runs as a scheduled Firebase Cloud Function, so the Firebase project must use the Blaze plan and have Cloud Scheduler enabled. It checks every minute and closes rooms when no players are connected or after ten minutes without activity. From the repository root, install the Functions dependencies, select the same Firebase project and deploy:

```sh
npm --prefix functions install
npx firebase-tools use historydocuments
npx firebase-tools deploy --only functions:cleanupEmptyClassroomRooms
```

If the project selected by `chat/chat-config.js` changes, select that project instead of `historydocuments`. The function checks every minute and deletes board-game rooms (and their chat) and any legacy Wikipedia speedrun rooms when their presence is empty or their last activity is at least ten minutes old. Existing rooms without an activity timestamp use their creation time as the inactivity baseline. Publish the updated Realtime Database rules above before deploying the function and updated pages.

### Add the Gemini API key

The answer grader uses a Gemini API key stored as a server-side Firebase secret. Create a key in [Google AI Studio](https://aistudio.google.com/app/apikey), then from the repository root run:

The `historydocuments` Firebase project must be on the Blaze pay-as-you-go plan with a billing account linked before Secret Manager or Cloud Functions can be enabled. Firebase/Google Cloud charges and Gemini API charges are separate; consider setting a billing budget alert first.

```sh
npx firebase-tools functions:secrets:set GEMINI_API_KEY --project historydocuments
npx firebase-tools deploy --only functions --project historydocuments
```

The first command prompts for the key; enter it at the prompt, not in the command itself. Do not put this key in `chat/chat-config.js`, website code, or a GitHub Pages secret. `chat-config.js` contains public Firebase web-app settings and is not where the Gemini key belongs. The grader sends the prompt and submitted answer to Gemini, and API usage may incur charges. After deploying the function, publish the website changes so Krillion and Noillirk can call it.

Chess piece silhouettes are from [Font Awesome Free](https://fontawesome.com), by Fonticons, Inc., and are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The admin control room can publish a site-wide theme and accent, set default theme and accent preferences for visitors who have not chosen a local theme, toggle confetti, send or clear an announcement, and request a refresh. It can be opened while a game is running. Refresh requests reload visitors who already have the updated arcade code open; users with older code, closed tabs, or offline browsers cannot be remotely refreshed. A force refresh may interrupt a game.
The **Fun** tab lets an admin launch a random game or trigger a one-off confetti burst in their current tab. Admins can also force a selected game for visitors with the current arcade page connected; this replaces any game they are currently playing in the arcade frame. Visitors with closed tabs, older code, or offline browsers are not affected.

The web config is public by design; never put a service-account key in this site. These rules let each Firebase UID reserve a case-insensitive username once, require that reservation for every new message, and limit profile access to its owner. Each message stores its Firebase UID, which you can match to the UID in **Authentication > Users** when moderating.

Visitors can submit game suggestions from the arcade library. The admin control room's **Suggestions** tab lists submissions by chat username, lets admins set Pending, WIP, Done, or Rejected, delete a suggestion, or block/unblock its submitter from future suggestions. A status change appears in a live alert while the submitter is online and stays visible until they select **Got it**; it is also available on their next visit. Guest suggestions are tied to the anonymous Firebase identity kept by that browser, so a guest can evade a suggestion block by starting a new anonymous session. To keep the same identity across devices, create an account from that browser before switching devices. Publish the updated `usernames`, `gameSuggestions`, `gameSuggestionBans`, `gameSuggestionNotifications`, and `gameSuggestionNotificationReads` rules above before enabling the feature.

Chat does not require an account: visitors can choose a name and send messages as guests. Creating an account while signed in as a guest links that guest UID to an email and password, keeping an already-claimed username attached to the account. Later, log in with the same email and password to restore the saved name. An older guest identity can only be linked from the browser where that guest session still exists. Admins can delete messages, ban or unban users from message controls, and ban or unban usernames in the admin panel. These actions require the `chatBans` rules above. Bans use both Firebase UID and username; because guest identities are anonymous, a determined visitor may evade a UID-only ban by starting a new guest identity, so also ban the username. Admin announcements are sent to connected visitors and appear above the game iframe. Admins can also override visitor themes, accent colors, and confetti effects. This is a public room, so messages and usernames are visible to every visitor. For a larger public audience, add abuse reporting and server-enforced rate limits before opening the room widely.