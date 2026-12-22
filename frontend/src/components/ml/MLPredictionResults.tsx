import { MLExpandableSection } from './MLExpandableSection';
import React from 'react';

import {
  BrainCircuit,

  Info,

  Database,
} from 'lucide-react';

import type {
  MLPredictionResponse,
  MLCoverageLevel,
} from '../../types/ml';


// ==================================================
// 1. Component properties
// ==================================================

interface MLPredictionResultsProps {
  result: MLPredictionResponse;
}


// ==================================================
// 2. Formatting helpers
// ==================================================

const formatNumber = (value: number) =>
  value.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  });

const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const coverageConfig: Record<
  MLCoverageLevel,
  {
    label: string;
    className: string;
  }
> = {

  very_limited: {
    label: 'Very Limited',
    className: 'text-red-700 bg-red-50',
  },

  limited: {
    label: 'Limited',
    className: 'text-amber-700 bg-amber-50',
  },

  within_reference_coverage: {
    label: 'Within Reference Coverage',
    className: 'text-blue-700 bg-blue-50',
  },

};


// ==================================================
// 3. Prediction results component
// ==================================================

export const MLPredictionResults: React.FC<
  MLPredictionResultsProps
> = ({ result }) => {

  const {
    input,
    prediction,
    data_coverage: coverage,
    model,
    warnings,
  } = result;

  const coverageStyle =
    coverageConfig[coverage.coverage_level];

  const trainingCards = [

    {
      label: 'Country Training Records',
      value: coverage.country_training_records,
    },

    {
      label: 'Matching Country-Disaster Records',
      value: coverage.country_disaster_training_records,
    },

    {
      label: 'Disaster Category Records',
      value: coverage.disaster_training_records,
    },

  ];

  return (

    <section
      aria-label="Historical ML prediction results"
      className="space-y-5 rounded-2xl border
      border-[#DCE6F2] bg-white p-5"
    >

      {/* Results header */}

      <div className="flex flex-wrap items-start
        justify-between gap-3">

        <div>

          <div className="flex items-center gap-2">

            <BrainCircuit
              className="w-5 h-5 text-blue-700"
            />

            <h3 className="text-lg font-bold
              text-[#0B1F3A]">

              Historical Injury Estimation Results

            </h3>

          </div>

          <p className="mt-2 text-xs text-[#71839B]">

            {input.disaster_type}
            {' · '}
            {input.country}
            {' · '}
            {monthNames[input.month - 1]}
            {' · '}
            {formatNumber(input.affected_population)}
            {' reported affected'}

          </p>

        </div>

        <span className="rounded-lg bg-blue-50
          px-3 py-1.5 text-xs font-semibold
          text-blue-700">

          Experimental

        </span>

      </div>


      {/* Primary results */}

      <div className="grid grid-cols-1
        md:grid-cols-2 gap-4">

        <div className="rounded-xl bg-[#F4F8FC]
          border border-[#DCE6F2] p-5">

          <p className="text-xs font-medium
            text-[#5B7290]">

            Estimated Historical Injuries

          </p>

          <p className="mt-2 text-3xl font-bold
            tabular-nums text-[#0B1F3A]">

            {formatNumber(
              prediction.estimated_injuries
            )}

          </p>

          <p className="mt-2 text-xs text-[#71839B]">

            Rounded estimate:{' '}

            {formatNumber(
              prediction.estimated_injuries_rounded
            )}

          </p>

          <p className="mt-2 text-xs text-[#71839B]">

            No validated prediction interval available.

          </p>

        </div>


        <div className="rounded-xl bg-[#F4F8FC]
          border border-[#DCE6F2] p-5">

          <p className="text-xs font-medium
            text-[#5B7290]">

            Historical Data Coverage

          </p>

          <div className={`mt-3 inline-block
            rounded-lg px-3 py-2 text-sm font-bold
            ${coverageStyle.className}`}>

            {coverageStyle.label}

          </div>

          <p className="mt-3 text-xs text-[#71839B]">

            Describes training data representation,
            not prediction confidence or reliability.

          </p>

        </div>

      </div>


      {/* Training coverage statistics */}

      <div>

        <div className="flex items-center gap-2 mb-3">

          <Database className="w-4 h-4 text-blue-700" />

          <h4 className="text-sm font-semibold
            text-[#0B1F3A]">

            Training Data Coverage

          </h4>

        </div>

        <div className="grid grid-cols-1
          sm:grid-cols-3 gap-3">

          {trainingCards.map(card => (

            <div
              key={card.label}
              className="rounded-xl border
              border-[#DCE6F2] p-4"
            >

              <p className="text-xs text-[#5B7290]">

                {card.label}

              </p>

              <p className="mt-2 text-xl font-bold
                text-[#0B1F3A] tabular-nums">

                {formatNumber(card.value)}

              </p>

            </div>

          ))}

        </div>

      </div>


      {/* Historical reference statistics */}

      <div className="rounded-xl border
        border-[#DCE6F2] p-4">

        <h4 className="text-sm font-semibold
          text-[#0B1F3A]">

          Historical Reference Statistics

        </h4>

        <div className="mt-3 grid grid-cols-1
          sm:grid-cols-2 gap-4">

          <div>

            <p className="text-xs text-[#71839B]">

              Observed Affected Population Range

            </p>

            <p className="mt-1 text-sm font-semibold
              text-[#0B1F3A]">

              {formatNumber(
                coverage.minimum_affected_population
              )}

              {' – '}

              {formatNumber(
                coverage.maximum_affected_population
              )}

            </p>

            <p className={`mt-1 text-xs ${
              coverage.within_disaster_population_range
                ? 'text-blue-700'
                : 'text-blue-700'
            }`}>

              {coverage.within_disaster_population_range
                ? 'Input within observed category range'
                : 'Input outside observed category range'}

            </p>

          </div>

          <div>

            <p className="text-xs text-[#71839B]">

              Historical Median Reported Injuries

            </p>

            <p className="mt-1 text-sm font-semibold
              text-[#0B1F3A]">

              {formatNumber(
                coverage.historical_disaster_median_injuries
              )}

            </p>

          </div>

          <div>

            <p className="text-xs text-[#71839B]">

              Historical Maximum Reported Injuries

            </p>

            <p className="mt-1 text-sm font-semibold
              text-[#0B1F3A]">

              {formatNumber(
                coverage.historical_disaster_maximum_injuries
              )}

            </p>

          </div>

          <div>

            <p className="text-xs text-[#71839B]">

              Dataset Reporting Level

            </p>

            <p className="mt-1 text-sm font-semibold
              text-[#0B1F3A]">

              {model.reporting_level}

            </p>

          </div>

        </div>

        <p className="mt-4 text-xs text-[#71839B]">

          Reference statistics describe historical
          disaster category records, not predicted
          limits or confidence intervals.

        </p>

      </div>


      {/* Coverage warnings */}

      {coverage.warnings.length > 0 && (

        <div className="rounded-xl bg-blue-50
          border border-[#DCE6F2] p-4">

          <div className="flex items-center gap-2
            text-[#5B7290]">

            <Info className="w-4 h-4" />

            <h4 className="text-sm font-semibold">

              Data Coverage Limitations

            </h4>

          </div>

          <ul className="mt-2 space-y-1 list-disc
            pl-5 text-xs text-[#5B7290]">

            {coverage.warnings.map((warning, index) => (

              <li key={index}>{warning}</li>

            ))}

          </ul>

        </div>

      )}


      {/* Permanent safety notice */}

      <div className="rounded-xl border
        border-[#DCE6F2] bg-blue-50 p-4">

        <div className="flex items-start gap-3">

          <Info
            className="w-5 h-5 shrink-0 text-blue-700"
          />

          <div>

            <h4 className="text-sm font-bold
              text-[#5B7290]">

              Experimental Research Use Only

            </h4>

            <p className="mt-1 text-xs
              leading-relaxed text-[#5B7290]">

              This estimate is based on historical
              country-event records with positive
              reported injuries. It is not validated
              for individual villages, early disaster
              forecasting, medical planning, severity
              classification or resource allocation.

            </p>

            <p className="mt-2 text-xs
              font-semibold text-[#5B7290]">

              Independent test performance indicates
              weak generalization.

            </p>

          </div>

        </div>

      </div>


      {/* Collapsible detailed warnings */}

      <MLExpandableSection
 className="group rounded-xl border
        border-[#DCE6F2] p-4"
 headerClassName="flex cursor-pointer
           items-center justify-between gap-3"
 title={<>


          <div className="flex items-center gap-2">

            <Info className="w-4 h-4 text-blue-700" />

            <span className="text-sm font-semibold
              text-[#0B1F3A]">

              Detailed Model Warnings

            </span>

          </div>

          

        
</>}
>

        <ul className="mt-4 list-disc pl-5
          space-y-2 text-xs leading-relaxed
          text-[#5B7290]">

          {warnings.map((warning, index) => (

            <li key={index}>{warning}</li>

          ))}

        </ul>

      </MLExpandableSection>


      {/* Model source information */}

      <div className="border-t border-[#E6EEF8]
        pt-4 text-xs text-[#71839B]">

        <p>

          Model: {model.algorithm}
          {' · '}
          Dataset: {model.dataset_source}

        </p>

        <p className="mt-1">

          Training period: {model.training_period}
          {' · '}
          Independent test period: {model.test_period}

        </p>

        <p className="mt-2 font-medium text-[#5B7290]">

          No operational records were modified
          according to the validated API response.

        </p>

      </div>

    </section>

  );

};