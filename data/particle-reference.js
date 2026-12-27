window.OPH_PARTICLE_REFERENCE = {
  "photon": {
    "earth": {
      "source": "https://www.quantumlab.nat.fau.de/english/basis/datas_Malus_law.txt",
      "method": "https://www.quantumlab.nat.fau.de/english/basis/index.html",
      "sha256": "4f72435b1d7595462818fd47680706ee1a35033cb3a1377b63d0b80504f4497e",
      "preparation": "FAU horizontal single-photon Malus scan, 2 June 2008",
      "rateAt30Hz": 13105,
      "publishedRatesHzByAngleDegrees": {
        "0": 16893,
        "30": 13105,
        "60": 4636,
        "90": 49,
        "150": 12600,
        "180": 17202,
        "210": 13031,
        "270": 72,
        "330": 12941
      },
      "rateUnit": "coincidences/s",
      "acquisitionDurationSeconds": null,
      "rawTotalHeralds": null,
      "rawTransmittedCounts": null,
      "rawReflectedCounts": null
    },
    "ideal": {
      "alignedProbability": "3/4",
      "orthogonalProbability": "1/4",
      "forecastHz": 12800.75,
      "residualObservedMinusForecastHz": 304.25,
      "appliedCalibrationAnglesDegrees": [
        0,
        180,
        90,
        270
      ]
    },
    "empirical": {
      "instrument": "FAU herald and transmitted detector; initially horizontal",
      "rateUnit": "coincidences/s",
      "crossedHz": "121/2",
      "parallelHz": "34095/2",
      "measuredNormalizedResponse": {
        "30": "26089/33974",
        "60": "9151/33974"
      },
      "controlRateAt60Hz": 4636,
      "classification": "Declared angle-specific historical response with supplied physical rate unit."
    },
    "closedBooks": [
      {
        "level": 4,
        "author": 3,
        "receiver": 0,
        "sourceEdition": 1,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "matchedRateHz": 13105,
        "controlRateHz": 4636,
        "idealForwardRateHz": 12800.75,
        "legacyPhotonTag": "Aligned",
        "publishedOriginalsSha256": "8708fc1e4eae5b7b3b7f7ea45a431b73d366dec318ab1d35cd1e485d55c0ea9f"
      },
      {
        "level": 5,
        "author": 3,
        "receiver": 0,
        "sourceEdition": 1,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "matchedRateHz": 13105,
        "controlRateHz": 4636,
        "idealForwardRateHz": 12800.75,
        "legacyPhotonTag": "Orthogonal",
        "publishedOriginalsSha256": "7419efb056acb66be9ff8bc04f82db7a539948641104fc72278a01392510b69a"
      },
      {
        "level": 6,
        "author": 3,
        "receiver": 0,
        "sourceEdition": 1,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "matchedRateHz": 13105,
        "controlRateHz": 4636,
        "idealForwardRateHz": 12800.75,
        "legacyPhotonTag": "Aligned",
        "publishedOriginalsSha256": "a860ef0821f83c5eb5493a6ea080c39004cfe0304d235aded8faef2bfb8eb3da"
      },
      {
        "level": 7,
        "author": 3,
        "receiver": 0,
        "sourceEdition": 1,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "matchedRateHz": 13105,
        "controlRateHz": 4636,
        "idealForwardRateHz": 12800.75,
        "legacyPhotonTag": "Aligned",
        "publishedOriginalsSha256": "4e622943b31ac2615af02369dd3e7abf01da1a3210a92b7ef7ced8bff4e6398d"
      },
      {
        "level": 8,
        "author": 3,
        "receiver": 0,
        "sourceEdition": 1,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "matchedRateHz": 13105,
        "controlRateHz": 4636,
        "idealForwardRateHz": 12800.75,
        "legacyPhotonTag": "Aligned",
        "publishedOriginalsSha256": "8a0883ea9f783684ea55012dec75a228031c83d6519e2398efab86d41e0d0a00"
      },
      {
        "level": 202,
        "author": 3,
        "receiver": 0,
        "sourceEdition": 1,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "matchedRateHz": 13105,
        "controlRateHz": 4636,
        "idealForwardRateHz": 12800.75,
        "legacyPhotonTag": "Aligned",
        "publishedOriginalsSha256": "4d2cf585dbb9ede6ad8251712c04aa17592ab068a16dae5aec7bf84c2a0acb43"
      }
    ]
  },
  "charge": {
    "earth": {
      "referenceChargeE": {
        "electron": -1,
        "positron": 1
      },
      "sourceURL": "https://pdg.lbl.gov/2025/listings/rpp2025-list-electron.pdf#page=2"
    },
    "protocol": "Two tagged source preparations. Bea supplies an ordinary electron calibration and derives the displayed positron charge from the antihydrogen and antiproton calibrations with charge additivity. Ada receives the instrument page and an independently readable calibration page in each exposure, using both orientations of an ideal sign detector.",
    "byLevel": [
      {
        "level": 4,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "settings": [
          {
            "polarity": 1,
            "rawSign": -1,
            "source": "electron",
            "tag": "L4/charge/electron/polarity/+1",
            "chargeE": -1,
            "staleCalibrationChargeE": -1
          },
          {
            "polarity": -1,
            "rawSign": 1,
            "source": "electron",
            "tag": "L4/charge/electron/polarity/-1",
            "chargeE": -1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": 1,
            "rawSign": 1,
            "source": "positron",
            "tag": "L4/charge/positron/polarity/+1",
            "chargeE": 1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": -1,
            "rawSign": -1,
            "source": "positron",
            "tag": "L4/charge/positron/polarity/-1",
            "chargeE": 1,
            "staleCalibrationChargeE": -1
          }
        ]
      },
      {
        "level": 5,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "settings": [
          {
            "polarity": 1,
            "rawSign": -1,
            "source": "electron",
            "tag": "L5/charge/electron/polarity/+1",
            "chargeE": -1,
            "staleCalibrationChargeE": -1
          },
          {
            "polarity": -1,
            "rawSign": 1,
            "source": "electron",
            "tag": "L5/charge/electron/polarity/-1",
            "chargeE": -1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": 1,
            "rawSign": 1,
            "source": "positron",
            "tag": "L5/charge/positron/polarity/+1",
            "chargeE": 1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": -1,
            "rawSign": -1,
            "source": "positron",
            "tag": "L5/charge/positron/polarity/-1",
            "chargeE": 1,
            "staleCalibrationChargeE": -1
          }
        ]
      },
      {
        "level": 6,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "settings": [
          {
            "polarity": 1,
            "rawSign": -1,
            "source": "electron",
            "tag": "L6/charge/electron/polarity/+1",
            "chargeE": -1,
            "staleCalibrationChargeE": -1
          },
          {
            "polarity": -1,
            "rawSign": 1,
            "source": "electron",
            "tag": "L6/charge/electron/polarity/-1",
            "chargeE": -1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": 1,
            "rawSign": 1,
            "source": "positron",
            "tag": "L6/charge/positron/polarity/+1",
            "chargeE": 1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": -1,
            "rawSign": -1,
            "source": "positron",
            "tag": "L6/charge/positron/polarity/-1",
            "chargeE": 1,
            "staleCalibrationChargeE": -1
          }
        ]
      },
      {
        "level": 7,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "settings": [
          {
            "polarity": 1,
            "rawSign": -1,
            "source": "electron",
            "tag": "L7/charge/electron/polarity/+1",
            "chargeE": -1,
            "staleCalibrationChargeE": -1
          },
          {
            "polarity": -1,
            "rawSign": 1,
            "source": "electron",
            "tag": "L7/charge/electron/polarity/-1",
            "chargeE": -1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": 1,
            "rawSign": 1,
            "source": "positron",
            "tag": "L7/charge/positron/polarity/+1",
            "chargeE": 1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": -1,
            "rawSign": -1,
            "source": "positron",
            "tag": "L7/charge/positron/polarity/-1",
            "chargeE": 1,
            "staleCalibrationChargeE": -1
          }
        ]
      },
      {
        "level": 8,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "settings": [
          {
            "polarity": 1,
            "rawSign": -1,
            "source": "electron",
            "tag": "L8/charge/electron/polarity/+1",
            "chargeE": -1,
            "staleCalibrationChargeE": -1
          },
          {
            "polarity": -1,
            "rawSign": 1,
            "source": "electron",
            "tag": "L8/charge/electron/polarity/-1",
            "chargeE": -1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": 1,
            "rawSign": 1,
            "source": "positron",
            "tag": "L8/charge/positron/polarity/+1",
            "chargeE": 1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": -1,
            "rawSign": -1,
            "source": "positron",
            "tag": "L8/charge/positron/polarity/-1",
            "chargeE": 1,
            "staleCalibrationChargeE": -1
          }
        ]
      },
      {
        "level": 202,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "settings": [
          {
            "polarity": 1,
            "rawSign": -1,
            "source": "electron",
            "tag": "L202/charge/electron/polarity/+1",
            "chargeE": -1,
            "staleCalibrationChargeE": -1
          },
          {
            "polarity": -1,
            "rawSign": 1,
            "source": "electron",
            "tag": "L202/charge/electron/polarity/-1",
            "chargeE": -1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": 1,
            "rawSign": 1,
            "source": "positron",
            "tag": "L202/charge/positron/polarity/+1",
            "chargeE": 1,
            "staleCalibrationChargeE": 1
          },
          {
            "polarity": -1,
            "rawSign": -1,
            "source": "positron",
            "tag": "L202/charge/positron/polarity/-1",
            "chargeE": 1,
            "staleCalibrationChargeE": -1
          }
        ]
      }
    ],
    "neutrality": {
      "inputs": {
        "antihydrogen": {
          "absNetChargeBoundPpb": "0.71",
          "confidencePercent": "68.3",
          "source": "https://doi.org/10.1038/nature16491"
        },
        "antiproton": {
          "absMagnitudeDifferenceFromProtonPpb": "0.7",
          "confidencePercent": "90",
          "signedSpecificChargeRatioPlusOne": "1.6e-10",
          "ratioError": "0.9e-10",
          "source": "https://arxiv.org/pdf/1304.4330#page=5"
        },
        "ordinaryProtonChargeE": "1",
        "composition": "one antiproton plus one positron; additive charge",
        "displayIncrementE": "1"
      },
      "forecast": {
        "roundedChargeE": "1",
        "positive": true,
        "conditionalRangeE": [
          "0.99999999859",
          "1.00000000141"
        ],
        "combinedHalfWidthPpb": "1.41"
      },
      "ordinaryElectronChargeE": -1
    },
    "signedAntiprotonControl": {
      "changedRatioPlusOne": "1.99999999984",
      "forecast": {
        "roundedChargeE": "-1",
        "positive": false,
        "conditionalRangeE": [
          "-1.00000000141",
          "-0.99999999859"
        ],
        "combinedHalfWidthPpb": "1.41"
      },
      "byLevel": [
        {
          "level": 4,
          "settings": [
            {
              "tag": "L4/charge/electron/polarity/+1",
              "source": "electron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L4/charge/electron/polarity/-1",
              "source": "electron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L4/charge/positron/polarity/+1",
              "source": "positron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            },
            {
              "tag": "L4/charge/positron/polarity/-1",
              "source": "positron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            }
          ]
        },
        {
          "level": 5,
          "settings": [
            {
              "tag": "L5/charge/electron/polarity/+1",
              "source": "electron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L5/charge/electron/polarity/-1",
              "source": "electron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L5/charge/positron/polarity/+1",
              "source": "positron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            },
            {
              "tag": "L5/charge/positron/polarity/-1",
              "source": "positron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            }
          ]
        },
        {
          "level": 6,
          "settings": [
            {
              "tag": "L6/charge/electron/polarity/+1",
              "source": "electron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L6/charge/electron/polarity/-1",
              "source": "electron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L6/charge/positron/polarity/+1",
              "source": "positron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            },
            {
              "tag": "L6/charge/positron/polarity/-1",
              "source": "positron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            }
          ]
        },
        {
          "level": 7,
          "settings": [
            {
              "tag": "L7/charge/electron/polarity/+1",
              "source": "electron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L7/charge/electron/polarity/-1",
              "source": "electron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L7/charge/positron/polarity/+1",
              "source": "positron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            },
            {
              "tag": "L7/charge/positron/polarity/-1",
              "source": "positron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            }
          ]
        },
        {
          "level": 8,
          "settings": [
            {
              "tag": "L8/charge/electron/polarity/+1",
              "source": "electron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L8/charge/electron/polarity/-1",
              "source": "electron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L8/charge/positron/polarity/+1",
              "source": "positron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            },
            {
              "tag": "L8/charge/positron/polarity/-1",
              "source": "positron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            }
          ]
        },
        {
          "level": 202,
          "settings": [
            {
              "tag": "L202/charge/electron/polarity/+1",
              "source": "electron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L202/charge/electron/polarity/-1",
              "source": "electron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": true
            },
            {
              "tag": "L202/charge/positron/polarity/+1",
              "source": "positron",
              "polarity": 1,
              "rawSign": -1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            },
            {
              "tag": "L202/charge/positron/polarity/-1",
              "source": "positron",
              "polarity": -1,
              "rawSign": 1,
              "chargeE": -1,
              "matchesUnchangedEarthReference": false
            }
          ]
        }
      ]
    }
  },
  "collision": {
    "earth": {
      "energyGeV": 2.8,
      "observedCandidates": 83802,
      "estimatedBackground": 2075,
      "luminosityPbInverse": 3.753,
      "hadronEfficiency": 0.7225,
      "radiativeFactor": 1.219,
      "bornMuonNb": 11.078,
      "reportedR": 2.233,
      "statR": 0.008,
      "systR": 0.055
    },
    "comparison": {
      "expectedCandidates": 83840.520431061,
      "reconstructedR": 2.231948014736459,
      "countResidualObservedMinusExpected": -38.520431061005,
      "observedMinusBackground": 81727,
      "triggerEfficiencyAssumed": 1,
      "sourceURL": "https://arxiv.org/pdf/2112.11728#page=7",
      "roundingOnlyRangeForR": [
        2.230480676102767,
        2.233416749310707
      ],
      "RIfRadiativeFactorOmitted": 2.7207446299637437,
      "selectedMuonCount": null
    },
    "legacy": {
      "label": "One seeded late ticket conditioned on an illustrative two-channel menu",
      "assumedHadronProbability": "2233/3233",
      "assumedMuonProbability": "1000/3233",
      "withHalfRelativeHadronAcceptance": "2233/4233",
      "perLevel": [
        {
          "level": 4,
          "collisionTicket": 2185,
          "archivedTag": "Hadronic tag"
        },
        {
          "level": 5,
          "collisionTicket": 2210,
          "archivedTag": "Hadronic tag"
        },
        {
          "level": 6,
          "collisionTicket": 3058,
          "archivedTag": "Muon-pair tag"
        },
        {
          "level": 7,
          "collisionTicket": 287,
          "archivedTag": "Hadronic tag"
        },
        {
          "level": 8,
          "collisionTicket": 2858,
          "archivedTag": "Muon-pair tag"
        },
        {
          "level": 202,
          "collisionTicket": 861,
          "archivedTag": "Hadronic tag"
        }
      ]
    },
    "closedBooks": [
      {
        "level": 4,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "tag": "L4/BESIII/2.8000GeV/TableII",
        "observedCandidates": 83802,
        "reportedR": 2.233
      },
      {
        "level": 5,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "tag": "L5/BESIII/2.8000GeV/TableII",
        "observedCandidates": 83802,
        "reportedR": 2.233
      },
      {
        "level": 6,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "tag": "L6/BESIII/2.8000GeV/TableII",
        "observedCandidates": 83802,
        "reportedR": 2.233
      },
      {
        "level": 7,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "tag": "L7/BESIII/2.8000GeV/TableII",
        "observedCandidates": 83802,
        "reportedR": 2.233
      },
      {
        "level": 8,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "tag": "L8/BESIII/2.8000GeV/TableII",
        "observedCandidates": 83802,
        "reportedR": 2.233
      },
      {
        "level": 202,
        "author": 3,
        "receiver": 0,
        "firstSeenEdition": 2,
        "retainedThroughEdition": 5,
        "checkedBothOrders": true,
        "tag": "L202/BESIII/2.8000GeV/TableII",
        "observedCandidates": 83802,
        "reportedR": 2.233
      }
    ]
  }
};
