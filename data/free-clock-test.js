"use strict";

window.freeClockTest = {
  "cases": [
    {
      "level": 4,
      "incident": [
        [
          12,
          8,
          "in",
          2,
          "1"
        ],
        [
          12,
          9,
          "out",
          0,
          "6"
        ]
      ],
      "payments": 7,
      "capture": "266",
      "firstReturn": null,
      "comparisonCopies": {
        "tritsPerBook": 1998,
        "mountedMarks": 2749248,
        "home0Seal": "20eccbfe852e300c21d6b7eec2ca4de46058fae8a048b2992dabe442068178a6",
        "home3Seal": "20eccbfe852e300c21d6b7eec2ca4de46058fae8a048b2992dabe442068178a6",
        "returnedWorkerSeal": "20eccbfe852e300c21d6b7eec2ca4de46058fae8a048b2992dabe442068178a6"
      },
      "pilot": {
        "legs": [
          {
            "sender": 1,
            "receiver": 12,
            "side": 0,
            "paidParity": 0,
            "interval": 64
          },
          {
            "sender": 12,
            "receiver": 1,
            "side": 2,
            "paidParity": 1,
            "interval": 96
          }
        ],
        "returnedSymbol": 1,
        "correctedRoundtrip": 128
      },
      "thirdVia3": {
        "home1DebitsAt": 22,
        "home1ReceivesAt": 23
      }
    },
    {
      "level": 202,
      "incident": [
        [
          12,
          8,
          "in",
          2,
          "1"
        ],
        [
          12,
          9,
          "out",
          0,
          "6"
        ]
      ],
      "payments": 7,
      "capture": "41315998049390537434494706752048189989275292685267576205290549704650361952269459114074325652482205302974450751563959894026",
      "firstReturn": null,
      "comparisonCopies": {
        "tritsPerBook": 2712,
        "mountedMarks": 3731712,
        "home0Seal": "5e066f5c6ac836fa053bdf3731cb5197045de8b27217060a35c4d5632fdf6d87",
        "home3Seal": "5e066f5c6ac836fa053bdf3731cb5197045de8b27217060a35c4d5632fdf6d87",
        "returnedWorkerSeal": "5e066f5c6ac836fa053bdf3731cb5197045de8b27217060a35c4d5632fdf6d87"
      },
      "pilot": {
        "legs": [
          {
            "sender": 1,
            "receiver": 12,
            "side": 0,
            "paidParity": 0,
            "interval": 64
          },
          {
            "sender": 12,
            "receiver": 1,
            "side": 2,
            "paidParity": 1,
            "interval": 96
          }
        ],
        "returnedSymbol": 1,
        "correctedRoundtrip": 128
      },
      "thirdVia3": {
        "home1DebitsAt": 22,
        "home1ReceivesAt": 23
      }
    }
  ],
  "assumedFreeClockExperiment": {
    "sendClock1": 128,
    "staticCorrectedRoundtrip": 128,
    "reflectionsClock12": [
      192,
      184.426510403
    ],
    "returnsClock1": [
      256,
      234.482927642
    ],
    "returnIntervals": [
      128,
      106.482927642
    ],
    "M": 64,
    "arealRadiusAtRelease": 192
  },
  "earthSource": "https://doi.org/10.1103/PhysRevLett.123.031101"
};
