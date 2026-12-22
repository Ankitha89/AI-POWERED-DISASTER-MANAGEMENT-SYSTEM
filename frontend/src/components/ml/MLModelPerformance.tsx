import { MLExpandableSection } from './MLExpandableSection';
import React from 'react';

import {
  BarChart3,

  Database,

  Info,
  Layers,
} from 'lucide-react';

import type {
  MLModelMetadata,
  MLModelPerformance as PerformanceData,
  MLEvaluationPerformance,
  MLMetrics,
} from '../../types/ml';


// ==================================================
// 1. Component properties
// ==================================================

interface MLModelPerformanceProps {
  metadata: MLModelMetadata;
  performance: PerformanceData;
}


// ==================================================
// 2. Formatting helpers
// ==================================================

const formatNumber = (
  value: number,
  digits = 2
) =>
  value.toLocaleString('en-IN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const formatCount = (value: number) =>
  value.toLocaleString('en-IN');

const metricKeys: (keyof MLMetrics)[] = [
  'MAE',
  'RMSE',
  'RMSLE',
  'R2',
];

const metricLabels: Record<keyof MLMetrics, string> = {
  MAE: 'MAE',
  RMSE: 'RMSE',
  RMSLE: 'RMSLE',
  R2: 'R²',
};


// ==================================================
// 3. Reusable MAE comparison component
// ==================================================

interface MAEComparisonProps {
  title: string;
  evaluation: MLEvaluationPerformance;
}

const MAEComparison: React.FC<
  MAEComparisonProps
> = ({ title, evaluation }) => {

  const baseline = evaluation.baseline_metrics.MAE;

  const selected = evaluation.model_metrics.MAE;

  const maximum = Math.max(
    baseline,
    selected,
    1
  );

  const improvement =
    evaluation.MAE_improvement_percent;

  const bars = [
    {
      label: 'Median Baseline',
      value: baseline,
      color: 'bg-slate-400',
    },
    {
      label: 'Random Forest',
      value: selected,
      color: 'bg-blue-600',
    },
  ];

  return (

    <div className="rounded-xl border
      border-[#DCE6F2] p-4 space-y-4">

      <div>

        <h4 className="text-sm font-bold
          text-[#0B1F3A]">

          {title}

        </h4>

        <p className="mt-1 text-xs text-[#71839B]">

          {evaluation.period}
          {' · '}
          {formatCount(evaluation.records)}
          {' records'}

        </p>

      </div>

      <p className="text-xs text-[#5B7290]">

        Mean Absolute Error — lower is better

      </p>

      {bars.map(bar => (

        <div key={bar.label}>

          <div className="flex justify-between
            items-center gap-3 mb-2">

            <span className="text-xs
              text-[#5B7290]">

              {bar.label}

            </span>

            <span className="text-sm font-semibold
              text-[#0B1F3A] tabular-nums">

              {formatNumber(bar.value)}

            </span>

          </div>

          <div className="h-3 rounded-full
            bg-slate-100 overflow-hidden">

            <div
              className={`h-full rounded-full
                ${bar.color}`}
              style={{
                width: `${bar.value / maximum * 100}%`,
              }}
            />

          </div>

        </div>

      ))}

      <p className={`text-xs font-semibold ${
        improvement > 0
          ? 'text-emerald-700'
          : improvement < 0
            ? 'text-blue-700'
            : 'text-[#5B7290]'
      }`}>

        {improvement > 0
          ? `${formatNumber(improvement)}% reduction in MAE`
          : improvement < 0
            ? `${formatNumber(Math.abs(improvement))}% increase in MAE`
            : 'No change in MAE'}

      </p>

    </div>

  );

};


// ==================================================
// 4. Main model performance component
// ==================================================

export const MLModelPerformance: React.FC<
  MLModelPerformanceProps
> = ({ metadata, performance }) => {

  const totalRecords =
    metadata.training_records +
    metadata.validation_records +
    metadata.test_records;

  const datasetSplits = [

    {
      label: 'Training',
      records: metadata.training_records,
      period: metadata.training_period,
      color: 'bg-blue-700',
    },

    {
      label: 'Validation',
      records: metadata.validation_records,
      period: metadata.validation_period,
      color: 'bg-blue-400',
    },

    {
      label: 'Independent Test',
      records: metadata.test_records,
      period: metadata.test_period,
      color: 'bg-slate-400',
    },

  ];

  const modelDetails = [

    {
      label: 'Algorithm',
      value: metadata.algorithm,
    },

    {
      label: 'Dataset',
      value: metadata.dataset_source,
    },

    {
      label: 'Reporting Level',
      value: metadata.reporting_level,
    },

    {
      label: 'Target Variable',
      value: 'Reported injuries',
    },

    {
      label: 'Target Transformation',
      value: metadata.target_transform,
    },

    {
      label: 'Model Selection Metric',
      value: performance.selection_metric,
    },

  ];

  return (

    <MLExpandableSection
 className="group rounded-2xl border
      border-[#DCE6F2] bg-white"
 headerClassName="flex cursor-pointer
         items-center justify-between
        gap-3 p-5"
 title={<>


        <div className="flex items-center gap-3">

          <BarChart3 className="w-5 h-5
            shrink-0 text-blue-700" />

          <div>

            <h3 className="text-base font-bold
              text-[#0B1F3A]">

              Model Performance & Technical Details

            </h3>

            <p className="mt-1 text-xs
              text-[#71839B]">

              Dataset, evaluation metrics,
              baseline comparison and limitations

            </p>

          </div>

        </div>

        

      
</>}
>


      <div className="border-t border-[#E6EEF8]
        p-5 space-y-6">


        {/* Model information */}

        <div>

          <h4 className="text-sm font-bold
            text-[#0B1F3A] mb-3">

            Selected Model Information

          </h4>

          <div className="grid grid-cols-1
            sm:grid-cols-2 lg:grid-cols-3 gap-3">

            {modelDetails.map(item => (

              <div
                key={item.label}
                className="rounded-xl border
                border-[#DCE6F2] bg-[#F4F8FC] p-3"
              >

                <p className="text-xs
                  text-[#71839B]">

                  {item.label}

                </p>

                <p className="mt-1 text-sm
                  font-semibold text-[#0B1F3A]">

                  {item.value}

                </p>

              </div>

            ))}

          </div>

        </div>


        {/* Dataset distribution */}

        <div>

          <div className="flex items-center
            gap-2 mb-3">

            <Database className="w-4 h-4
              text-blue-700" />

            <h4 className="text-sm font-bold
              text-[#0B1F3A]">

              Chronological Dataset Distribution

            </h4>

          </div>

          <p className="text-xs text-[#71839B]
            mb-4">

            Total eligible model records:{' '}

            {formatCount(totalRecords)}

          </p>

          <div className="grid grid-cols-1
            sm:grid-cols-3 gap-3">

            {datasetSplits.map(split => (

              <div
                key={split.label}
                className="rounded-xl border
                border-[#DCE6F2] p-4"
              >

                <div className="flex items-center
                  gap-2">

                  <span className={`w-2.5 h-2.5
                    rounded-full ${split.color}`} />

                  <span className="text-xs
                    text-[#5B7290]">

                    {split.label}

                  </span>

                </div>

                <p className="mt-2 text-2xl
                  font-bold text-[#0B1F3A]">

                  {formatCount(split.records)}

                </p>

                <p className="mt-1 text-xs
                  text-[#71839B]">

                  {split.period}

                </p>

                <p className="mt-1 text-xs
                  font-medium text-[#5B7290]">

                  {formatNumber(
                    split.records / totalRecords * 100,
                    1
                  )}%

                </p>

              </div>

            ))}

          </div>

          <div className="mt-4 flex h-3
            overflow-hidden rounded-full">

            {datasetSplits.map(split => (

              <div
                key={split.label}
                className={split.color}
                style={{
                  width: `${
                    split.records / totalRecords * 100
                  }%`,
                }}
                title={`${split.label}: ${split.records}`}
              />

            ))}

          </div>

          <p className="mt-3 text-xs
            leading-relaxed text-[#71839B]">

            The model was selected using validation
            performance. Independent test records
            were reserved for final evaluation.

          </p>

        </div>


        {/* Baseline comparison */}

        <div>

          <h4 className="text-sm font-bold
            text-[#0B1F3A] mb-3">

            Baseline Comparison

          </h4>

          <div className="grid grid-cols-1
            lg:grid-cols-2 gap-4">

            <MAEComparison
              title="Validation Performance"
              evaluation={performance.validation}
            />

            <MAEComparison
              title="Independent Test Performance"
              evaluation={performance.test}
            />

          </div>

        </div>


        {/* Evaluation metrics table */}

        <div>

          <h4 className="text-sm font-bold
            text-[#0B1F3A] mb-3">

            Regression Evaluation Metrics

          </h4>

          <div className="overflow-x-auto
            rounded-xl border border-[#DCE6F2]">

            <table className="w-full min-w-[650px]
              text-sm">

              <thead className="bg-[#F4F8FC]
                text-[#5B7290]">

                <tr>

                  <th className="px-4 py-3
                    text-left text-xs">

                    Metric

                  </th>

                  <th className="px-4 py-3
                    text-right text-xs">

                    Validation Baseline

                  </th>

                  <th className="px-4 py-3
                    text-right text-xs">

                    Validation Model

                  </th>

                  <th className="px-4 py-3
                    text-right text-xs">

                    Test Baseline

                  </th>

                  <th className="px-4 py-3
                    text-right text-xs">

                    Test Model

                  </th>

                </tr>

              </thead>

              <tbody className="divide-y
                divide-[#E6EEF8]">

                {metricKeys.map(metric => {

                  const digits =
                    metric === 'R2' ||
                    metric === 'RMSLE'
                      ? 4
                      : 2;

                  return (

                    <tr key={metric}>

                      <td className="px-4 py-3
                        font-semibold text-[#0B1F3A]">

                        {metricLabels[metric]}

                      </td>

                      <td className="px-4 py-3
                        text-right text-[#5B7290]">

                        {formatNumber(
                          performance.validation
                            .baseline_metrics[metric],
                          digits
                        )}

                      </td>

                      <td className="px-4 py-3
                        text-right font-semibold
                        text-[#0B1F3A]">

                        {formatNumber(
                          performance.validation
                            .model_metrics[metric],
                          digits
                        )}

                      </td>

                      <td className="px-4 py-3
                        text-right text-[#5B7290]">

                        {formatNumber(
                          performance.test
                            .baseline_metrics[metric],
                          digits
                        )}

                      </td>

                      <td className="px-4 py-3
                        text-right font-semibold
                        text-[#0B1F3A]">

                        {formatNumber(
                          performance.test
                            .model_metrics[metric],
                          digits
                        )}

                      </td>

                    </tr>

                  );

                })}

              </tbody>

            </table>

          </div>

          <p className="mt-3 text-xs
            text-[#71839B]">

            R² is a regression evaluation metric,
            not classification accuracy or
            prediction confidence.

          </p>

        </div>


        {/* Performance limitation */}

        <div className="rounded-xl border
          border-[#DCE6F2] bg-blue-50 p-4">

          <div className="flex items-start gap-3">

            <Info className="w-5 h-5
              shrink-0 text-blue-700" />

            <div>

              <h4 className="text-sm font-bold
                text-[#5B7290]">

                Independent Test Limitation

              </h4>

              <p className="mt-2 text-xs
                leading-relaxed text-[#5B7290]">

                {performance.performance_warning}

              </p>

              <p className="mt-2 text-xs
                font-semibold text-[#5B7290]">

                This model is experimental and is
                not approved for operational
                disaster response.

              </p>

            </div>

          </div>

        </div>


        {/* Input features */}

        <MLExpandableSection
 className="rounded-xl border
          border-[#DCE6F2] p-4"
 headerClassName="flex cursor-pointer
             items-center
            justify-between gap-3"
 title={<>


            <div className="flex items-center gap-2">

              <Layers className="w-4 h-4
                text-blue-700" />

              <span className="text-sm font-semibold
                text-[#0B1F3A]">

                Input Features and Preprocessing

              </span>

            </div>

            

          
</>}
>

          <div className="mt-4 space-y-3">

            <div className="flex flex-wrap gap-2">

              {metadata.features.map(feature => (

                <span
                  key={feature}
                  className="rounded-lg bg-[#F4F8FC]
                  border border-[#DCE6F2]
                  px-3 py-2 text-xs font-mono
                  text-[#0B1F3A]"
                >

                  {feature}

                </span>

              ))}

            </div>

            <p className="text-xs leading-relaxed
              text-[#5B7290]">

              Disaster type and country use
              categorical encoding. Affected
              population uses log1p transformation.
              Month is represented through cyclical
              sine and cosine features.

            </p>

            <p className="text-xs leading-relaxed
              text-[#5B7290]">

              The injury target uses log1p
              transformation during training,
              followed by inverse transformation
              to produce injury estimates.

            </p>

          </div>

        </MLExpandableSection>


        {/* Metric definitions */}

        <MLExpandableSection
 className="rounded-xl border
          border-[#DCE6F2] p-4"
 headerClassName="flex cursor-pointer
             items-center
            justify-between gap-3"
 title={<>


            <div className="flex items-center gap-2">

              <Info className="w-4 h-4
                text-blue-700" />

              <span className="text-sm font-semibold
                text-[#0B1F3A]">

                Metric Definitions

              </span>

            </div>

            

          
</>}
>

          <div className="mt-4 space-y-3">

            {metricKeys.map(metric => (

              <div key={metric}>

                <p className="text-xs font-bold
                  text-[#0B1F3A]">

                  {metricLabels[metric]}

                </p>

                <p className="mt-1 text-xs
                  leading-relaxed text-[#5B7290]">

                  {performance.metric_definitions[metric]}

                </p>

              </div>

            ))}

          </div>

        </MLExpandableSection>


        {/* Research limitations */}

        <MLExpandableSection
 className="rounded-xl border
          border-[#DCE6F2] p-4"
 headerClassName="flex cursor-pointer
             items-center
            justify-between gap-3"
 title={<>


            <div className="flex items-center gap-2">

              <Info className="w-4 h-4
                text-blue-700" />

              <span className="text-sm font-semibold
                text-[#0B1F3A]">

                Research Limitations

              </span>

            </div>

            

          
</>}
>

          <ul className="mt-4 list-disc pl-5
            space-y-2 text-xs leading-relaxed
            text-[#5B7290]">

            {metadata.limitations.map(
              (limitation, index) => (

                <li key={index}>

                  {limitation}

                </li>

              )
            )}

          </ul>

        </MLExpandableSection>


        {/* Model safety information */}

        <div className="border-t border-[#E6EEF8]
          pt-4 space-y-2 text-xs text-[#71839B]">

          <p>
            Model selection frozen: Yes
          </p>

          <p>
            Independent test evaluation completed: Yes
          </p>

          <p>
            Positive reported injury records only: Yes
          </p>

          <p className="font-semibold
            text-[#5B7290]">

            Operational use and automatic resource
            allocation are not enabled for this model.

          </p>

        </div>

      </div>

    </MLExpandableSection>

  );

};